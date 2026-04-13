// mock_esp32.js  —  rssi_batch formatı (ESP32 firmware v3 ile uyumlu)
const WebSocket = require('ws');

const BACKEND_URL = 'ws://127.0.0.1:3000/esp32';
const VERSION     = '3.0.0';

// Simüle edilecek node'lar ve onların ESP MAC ID'leri
const NODES = [
  { id: 'ceiling_1', mac: 'aabbcc001100' },
  { id: 'ceiling_2', mac: 'aabbcc002200' },
  { id: 'ceiling_3', mac: 'aabbcc003300' },
];

// Her node'un her beacon'a olan temel RSSI değerleri
const BASE_RSSI = {
  ceiling_1: { 'ff:ff:11:8c:37:ca': -45, 'ff:ff:11:8b:51:2c': -72, 'ff:ff:11:8b:36:6b': -65 },
  ceiling_2: { 'ff:ff:11:8c:37:ca': -70, 'ff:ff:11:8b:51:2c': -50, 'ff:ff:11:8b:36:6b': -60 },
  ceiling_3: { 'ff:ff:11:8c:37:ca': -80, 'ff:ff:11:8b:51:2c': -68, 'ff:ff:11:8b:36:6b': -47 },
};

const sockets = {};

function initSocket(node) {
  const ws = new WebSocket(BACKEND_URL);

  ws.on('open', () => {
    console.log(`[${node.id}] Bağlandı`);
    sockets[node.id] = ws;

    // Firmware ile aynı: bağlanınca önce 'connect' mesajı gönder
    ws.send(JSON.stringify({
      type:      'connect',
      esp_id:    node.mac,
      version:   VERSION,
      wifi_rssi: -40 - Math.floor(Math.random() * 20),
    }));
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'whitelist') {
        console.log(`[${node.id}] Whitelist alındı: ${(msg.macs || []).join(', ')}`);
      }
    } catch (_) {}
  });

  ws.on('error', (err) => console.error(`[${node.id}] Hata:`, err.message));
  ws.on('close', () => {
    console.log(`[${node.id}] Bağlantı kapandı`);
    delete sockets[node.id];
  });
}

function sendBatch(node) {
  const ws = sockets[node.id];
  if (!ws || ws.readyState !== WebSocket.OPEN) return;

  const baseValues = BASE_RSSI[node.id];
  const beacons = Object.entries(baseValues).map(([mac, base]) => ({
    mac,
    rssi: base + Math.floor(Math.random() * 10) - 5, // ±5 dBm gürültü
  }));

  const payload = JSON.stringify({
    type:      'rssi_batch',
    esp_id:    node.mac,
    version:   VERSION,
    wifi_rssi: -40 - Math.floor(Math.random() * 20),
    beacons,
  });

  ws.send(payload);
  console.log(`[${node.id}] rssi_batch gönderildi → ${beacons.length} beacon`);
}

function simulate() {
  console.log('Mock ESP32 başlatılıyor (rssi_batch modu)...');

  NODES.forEach(node => initSocket(node));

  // Her 2 saniyede bir tüm node'lardan batch gönder
  setInterval(() => {
    NODES.forEach(node => sendBatch(node));
  }, 2000);

  // Her 15 saniyede bir beacon'ların "yakın" ESP'sini değiştir (hareket simülasyonu)
  setInterval(() => {
    console.log('>> Beacon konumları karıştırılıyor (hareket simülasyonu)');
    const macs = Object.keys(BASE_RSSI.ceiling_1);
    macs.forEach(mac => {
      const vals = NODES.map(n => BASE_RSSI[n.id][mac]);
      // Sola döndür: ceiling_1 ← ceiling_2, ceiling_2 ← ceiling_3, ...
      NODES.forEach((n, i) => { BASE_RSSI[n.id][mac] = vals[(i + 1) % NODES.length]; });
    });
  }, 15000);

  // Her 25 saniyede ceiling_2'yi kopar → reconnect
  setInterval(() => {
    const target = NODES[1];
    if (sockets[target.id]) {
      console.log(`\n>>> WiFi kopması simüle ediliyor: ${target.id}\n`);
      sockets[target.id].close();
      setTimeout(() => {
        console.log(`>>> ${target.id} yeniden bağlanıyor...`);
        initSocket(target);
      }, 5000);
    }
  }, 25000);
}

simulate();
