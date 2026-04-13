const store = require('../../shared/store');

class EspService {
  resetEsp(espId) {
    const ws = store.getEspConnections().get(espId);
    if (ws) {
      ws.terminate();
      return true;
    }
    return false;
  }
}

module.exports = new EspService();
