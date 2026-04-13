const beaconRepository = require('./beacon.repository');
const store = require('../../shared/store');
const logger = require('../../utils/logger');

class BeaconService {
  getWhitelist() {
    return beaconRepository.getWhitelist();
  }

  setWhitelist(list) {
    beaconRepository.setWhitelist(list);
    this.broadcastWhitelistToAll();
    logger.info(`[Whitelist] Updated: ${list.length} entries → pushed to all ESP32s`);
  }

  broadcastWhitelistToEsp(ws) {
    const list = beaconRepository.getWhitelist();
    if (ws.readyState === 1) { // 1 = WebSocket.OPEN
      ws.send(JSON.stringify({ type: 'whitelist', macs: list.map(b => b.mac) }));
    }
  }

  broadcastWhitelistToAll() {
    const connections = store.getEspConnections();
    for (const ws of connections.values()) {
      this.broadcastWhitelistToEsp(ws);
    }
  }
}

module.exports = new BeaconService();
