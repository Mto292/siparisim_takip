// In-memory application state

class Store {
  constructor() {
    this.espConnections = new Map();  // esp_id → WebSocket 
    this.espNodes = {};               // esp_id → { isOnline, version, wifi_rssi, connectedAt }
    this.rssiHistory = {};            // `${esp_id}::${beacon_mac}` → number[]
    this.lastSeenMap = {};            // `${esp_id}::${beacon_mac}` → timestamp
    this.beaconWhitelist = [];        // [{ name, mac }]
  }

  getEspConnections() { return this.espConnections; }
  getEspNodes() { return this.espNodes; }
  getRssiHistory() { return this.rssiHistory; }
  getLastSeenMap() { return this.lastSeenMap; }
  getBeaconWhitelist() { return this.beaconWhitelist; }

  setBeaconWhitelist(list) {
    this.beaconWhitelist = list;
  }
}

// Export singleton instance
module.exports = new Store();
