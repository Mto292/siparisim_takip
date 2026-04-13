/**
 * ESP32 Indoor Tracking Firmware
 * Version: 3.0.0
 *
 * Changelog v3:
 *  - millis() overflow fix: uint32_t everywhere
 *  - Non-blocking WiFi reconnect (no more setup() hang)
 *  - unordered_map<string,int> → O(1) beacon buffer vs O(n) vector scan
 *  - Whitelist stored as unordered_set → O(1) lookup
 *  - Single JSON batch payload instead of N individual WS messages
 *  - All magic numbers moved to named constants at top
 *  - BLE scan duration is explicit (non-zero) + clearResults() to free heap
 *  - Heartbeat + reconnect tuning for stable long-run
 *  - Serial output guarded by DEBUG flag to save CPU on production
 */

#include <ArduinoJson.h>
#include <BLEAdvertisedDevice.h>
#include <BLEDevice.h>
#include <BLEScan.h>
#include <HTTPUpdate.h>
#include <WebSocketsClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <esp_wifi.h>
#include <unordered_map>
#include <unordered_set>
#include <string>

// ============================================================
//  DEBUG — Serial.println masrafını production'da kapat
// ============================================================
#define DEBUG 1

#if DEBUG
  #define LOG(x)   Serial.println(x)
  #define LOGF(...)  Serial.printf(__VA_ARGS__)
#else
  #define LOG(x)
  #define LOGF(...)
#endif

// ============================================================
//  WiFi Credentials
// ============================================================
static const char *WIFI_SSID     = "Türkmen 2";
static const char *WIFI_PASSWORD = "Turkmen25";

// ============================================================
//  WebSocket
// ============================================================
static const char    *WS_HOST = "192.168.1.116";
static const uint16_t WS_PORT = 3000;
static const char    *WS_PATH = "/esp32";

// ============================================================
//  Timing Constants  (all uint32_t, millis‑compatible)
// ============================================================
static const uint32_t BLE_SCAN_DURATION_MS  = 600;   // BLE aktif tarama süresi
static const uint32_t SEND_INTERVAL_MS      = 700;   // Batch gönderim aralığı
static const uint32_t WIFI_RETRY_INTERVAL_MS = 5000; // WiFi yeniden bağlanma bekleme
static const uint32_t WS_RECONNECT_MS       = 2000;  // WS yeniden bağlanma aralığı
static const uint32_t WS_HEARTBEAT_MS       = 20000; // Heartbeat ping aralığı
static const uint32_t WS_HEARTBEAT_TIMEOUT  = 4000;  // Heartbeat cevap timeout
static const uint8_t  WS_HEARTBEAT_RETRIES  = 2;     // Cevapsız ping → disconnect

// BLE scan parametreleri (unit: 0.625 ms cinsinden)
static const uint16_t BLE_INTERVAL = 100; // ~62.5 ms
static const uint16_t BLE_WINDOW   = 50;  // ~31.25 ms (window <= interval şart)

// ============================================================
//  Firmware Version
// ============================================================
static const char *VERSION = "3.0.0";

// ============================================================
//  Global State
// ============================================================
static String ESP_ID = "";

static WebSocketsClient webSocket;
static BLEScan         *pBLEScan = nullptr;

// Whitelist: MAC → O(1) lookup
static std::unordered_set<std::string> allowedBeacons;

// Buffer: MAC → son RSSI (güncelleme O(1), vektör scan yok)
static std::unordered_map<std::string, int> beaconBuffer;

// Durum
static bool     bleScanning    = false;
static bool     wsConnected    = false;
static uint32_t lastScanStart  = 0;
static uint32_t lastSend       = 0;
static uint32_t lastWifiCheck  = 0;

// ============================================================
//  Forward Declarations
// ============================================================
void startBLEScan();
void stopBLEScan();
void sendBatch();
void sendConnectMsg();
void performOTA(const String &url);
void checkWiFi();

// ============================================================
//  WebSocket: Batch JSON Gönderim
//  Tüm beacon'ları TEK bir mesajda gönderir → bant genişliği tasarrufu
// ============================================================
void sendBatch() {
  if (!wsConnected || beaconBuffer.empty()) {
    beaconBuffer.clear();
    return;
  }

  // Dinamik document: her beacon ~48 byte, + 128 byte header
  const size_t docSize = 128 + beaconBuffer.size() * 64;
  DynamicJsonDocument doc(docSize);

  doc["type"]      = "rssi_batch";
  doc["esp_id"]    = ESP_ID;
  doc["version"]   = VERSION;
  doc["wifi_rssi"] = WiFi.RSSI();

  JsonArray beacons = doc.createNestedArray("beacons");
  for (auto &entry : beaconBuffer) {
    JsonObject obj = beacons.createNestedObject();
    obj["mac"]  = entry.first.c_str();
    obj["rssi"] = entry.second;
  }

  String json;
  json.reserve(docSize);
  serializeJson(doc, json);
  webSocket.sendTXT(json);

  LOGF("[WS] Batch gönderildi: %u beacon\n", (unsigned)beaconBuffer.size());
  LOG(json);

  beaconBuffer.clear();
}

// ============================================================
//  WebSocket: Bağlantı Mesajı
// ============================================================
void sendConnectMsg() {
  StaticJsonDocument<192> doc;
  doc["type"]      = "connect";
  doc["esp_id"]    = ESP_ID;
  doc["version"]   = VERSION;
  doc["wifi_rssi"] = WiFi.RSSI();

  String json;
  serializeJson(doc, json);
  webSocket.sendTXT(json);
  LOG("[WS] Connect mesajı gönderildi");
}

// ============================================================
//  OTA Güncelleme
// ============================================================
void performOTA(const String &url) {
  LOGF("[OTA] URL: %s\n", url.c_str());

  // BLE scan durdur, bellekte yer aç
  stopBLEScan();

  WiFiClientSecure client;
  client.setInsecure(); // TODO: Üretimde CA sertifikası kullan

  t_httpUpdate_return ret = httpUpdate.update(client, url);

  switch (ret) {
    case HTTP_UPDATE_FAILED:
      LOGF("[OTA] Hata: %d - %s\n",
           httpUpdate.getLastError(),
           httpUpdate.getLastErrorString().c_str());
      break;
    case HTTP_UPDATE_NO_UPDATES:
      LOG("[OTA] Güncelleme bulunamadı");
      break;
    case HTTP_UPDATE_OK:
      LOG("[OTA] Başarılı → Yeniden başlatılıyor");
      break;
  }
}

// ============================================================
//  WebSocket Event Handler
// ============================================================
void webSocketEvent(WStype_t type, uint8_t *payload, size_t length) {
  switch (type) {

    case WStype_CONNECTED:
      wsConnected = true;
      LOG("[WS] Bağlandı");
      sendConnectMsg();
      break;

    case WStype_DISCONNECTED:
      wsConnected = false;
      LOG("[WS] Bağlantı kesildi");
      break;

    case WStype_TEXT: {
      // 1024 byte yeterli; büyük whitelist için DynamicJsonDocument kullan
      StaticJsonDocument<1024> doc;
      DeserializationError err = deserializeJson(doc, payload, length);
      if (err) {
        LOGF("[JSON] Hata: %s\n", err.c_str());
        return;
      }

      const char *msgType = doc["type"] | "";

      // ---------- WHITELIST ----------
      if (strcmp(msgType, "whitelist") == 0) {
        allowedBeacons.clear();
        for (JsonVariant v : doc["macs"].as<JsonArray>()) {
          const char *mac = v.as<const char *>();
          if (mac) allowedBeacons.insert(mac);
        }
        LOGF("[WL] Whitelist güncellendi: %u beacon\n", (unsigned)allowedBeacons.size());

      // ---------- OTA ----------
      } else if (strcmp(msgType, "update") == 0) {
        String url = doc["data"] | "";
        if (url.length()) performOTA(url);

      // ---------- RESTART ----------
      } else if (strcmp(msgType, "restart") == 0) {
        LOG("[CMD] Yeniden başlatılıyor...");
        delay(200);
        ESP.restart();

      // ---------- PING (sunucu tarafı canlılık) ----------
      } else if (strcmp(msgType, "ping") == 0) {
        StaticJsonDocument<64> pong;
        pong["type"]   = "pong";
        pong["esp_id"] = ESP_ID;
        String out;
        serializeJson(pong, out);
        webSocket.sendTXT(out);
      }
    } break;

    case WStype_PING:
      LOG("[WS] Ping alındı");
      break;

    case WStype_PONG:
      LOG("[WS] Pong alındı");
      break;

    default:
      break;
  }
}

// ============================================================
//  BLE Callback — ISR-benzeri, hızlı tutulmalı
// ============================================================
class ScanCallbacks : public BLEAdvertisedDeviceCallbacks {
  void onResult(BLEAdvertisedDevice device) override {
    // c_str() → std::string, heap allocation yok
    std::string mac = device.getAddress().toString();

    // O(1) whitelist kontrolü
    if (allowedBeacons.find(mac) == allowedBeacons.end()) return;

    // O(1) buffer güncelleme/ekleme
    // RSSI exponential smoothing: yeni = 0.4*yeni + 0.6*eski (stabilite)
    auto it = beaconBuffer.find(mac);
    if (it != beaconBuffer.end()) {
      it->second = (int)(0.4f * device.getRSSI() + 0.6f * it->second);
    } else {
      beaconBuffer[mac] = device.getRSSI();
    }
  }
};

// ============================================================
//  BLE Kontrol
// ============================================================
void startBLEScan() {
  if (bleScanning) return;
  pBLEScan->clearResults(); // heap'i boşalt
  // duration=0 → non-blocking continuous tarama
  pBLEScan->start(0, nullptr, false);
  bleScanning  = true;
  lastScanStart = millis();
  LOG("[BLE] Tarama başladı");
}

void stopBLEScan() {
  if (!bleScanning) return;
  pBLEScan->stop();
  pBLEScan->clearResults();
  bleScanning = false;
  LOG("[BLE] Tarama durdu");
}

// ============================================================
//  WiFi Reconnect (non-blocking)
// ============================================================
void checkWiFi() {
  uint32_t now = millis();
  if (WiFi.status() == WL_CONNECTED) return;
  if (now - lastWifiCheck < WIFI_RETRY_INTERVAL_MS) return;

  lastWifiCheck = now;
  LOG("[WiFi] Bağlantı kesildi, yeniden bağlanıyor...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

// ============================================================
//  SETUP
// ============================================================
void setup() {
  Serial.begin(115200);
  delay(500); // Serial init için kısa bekleme

  // Power save kapalı → max throughput
  esp_wifi_set_ps(WIFI_PS_NONE);

  // Cihaz ID (MAC tabanlı, HEX string)
  ESP_ID = String((uint64_t)ESP.getEfuseMac(), HEX);
  LOGF("[BOOT] ESP_ID: %s | Version: %s\n", ESP_ID.c_str(), VERSION);

  // ---- WiFi (non-blocking başlatma) ----
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);  // OS seviyesinde otomatik reconnect
  WiFi.persistent(false);       // Flash yazımını azalt
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  LOG("[WiFi] Bağlanılıyor...");
  uint32_t wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 10000) {
    delay(300);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    LOGF("\n[WiFi] Bağlandı: %s\n", WiFi.localIP().toString().c_str());
  } else {
    LOG("\n[WiFi] İlk bağlantı timeout — loop'ta retry yapılacak");
  }

  // ---- WebSocket ----
  webSocket.begin(WS_HOST, WS_PORT, WS_PATH);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(WS_RECONNECT_MS);
  webSocket.enableHeartbeat(WS_HEARTBEAT_MS, WS_HEARTBEAT_TIMEOUT, WS_HEARTBEAT_RETRIES);

  // ---- BLE ----
  BLEDevice::init("");
  pBLEScan = BLEDevice::getScan();
  pBLEScan->setAdvertisedDeviceCallbacks(new ScanCallbacks(), /*wantDuplicates=*/true);
  pBLEScan->setActiveScan(false); // Passive scan: daha az güç, sadece MAC+RSSI lazım
  pBLEScan->setInterval(BLE_INTERVAL);
  pBLEScan->setWindow(BLE_WINDOW);

  // İlk BLE taramayı başlat
  startBLEScan();
}

// ============================================================
//  LOOP
// ============================================================
void loop() {
  uint32_t now = millis();

  // (1) WiFi sağlığını kontrol et
  checkWiFi();

  // (2) WebSocket loop (reconnect, heartbeat, event dispatch)
  webSocket.loop();

  // (3) BLE zaman dilimleme: BLE_SCAN_DURATION_MS taradıktan sonra dur ve gönder
  if (bleScanning && (now - lastScanStart >= BLE_SCAN_DURATION_MS)) {
    stopBLEScan();
  }

  // (4) BLE duruyorsa ve send aralığı geldiyse batch gönder
  if (!bleScanning && (now - lastSend >= SEND_INTERVAL_MS)) {
    sendBatch();
    lastSend = now;
    // Gönderimden sonra yeni taramayı başlat
    startBLEScan();
  }
}
