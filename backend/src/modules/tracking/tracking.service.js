const store = require('../../shared/store');
const { MAX_SAMPLES, BEACON_TIMEOUT_MS } = require('../../config/env');
const logger = require('../../utils/logger');

class TrackingService {
  addSample(espId, mac, rssi) {
    const rssiHistory = store.getRssiHistory();
    const lastSeenMap = store.getLastSeenMap();
    const k = `${espId}::${mac}`;
    
    if (!rssiHistory[k]) rssiHistory[k] = [];
    rssiHistory[k].push(rssi);
    if (rssiHistory[k].length > MAX_SAMPLES) rssiHistory[k].shift();
    lastSeenMap[k] = Date.now();
  }

  smoothOf(espId, mac) {
    const rssiHistory = store.getRssiHistory();
    const k = `${espId}::${mac}`;
    const a = rssiHistory[k];
    if (!a || a.length === 0) return null;
    return a.reduce((s, v) => s + v, 0) / a.length;
  }

  computeAssignments() {
    const rssiHistory = store.getRssiHistory();
    const espNodes = store.getEspNodes();
    const lastSeenMap = store.getLastSeenMap();
    
    const macs = new Set(Object.keys(rssiHistory).map(k => k.split('::')[1]));
    const assignments = {};

    for (const mac of macs) {
      let bestEsp = null;
      let bestSmooth = -Infinity;

      for (const espId of Object.keys(espNodes)) {
        if (!espNodes[espId].isOnline) continue;
        const s = this.smoothOf(espId, mac);
        if (s !== null && s > bestSmooth) {
          bestSmooth = s;
          bestEsp = espId;
        }
      }

      if (bestEsp) {
        const k = `${bestEsp}::${mac}`;
        assignments[mac] = {
          espId: bestEsp,
          smoothRssi: Math.round(bestSmooth * 10) / 10,
          readings: rssiHistory[k]?.length ?? 0,
          history: rssiHistory[k] ?? [],
          lastSeen: lastSeenMap[k] ?? null
        };
      }
    }

    return assignments;
  }

  getState() {
    return {
      espNodes: store.getEspNodes(),
      assignments: this.computeAssignments()
    };
  }

  cleanupStaleBeacons() {
    const lastSeenMap = store.getLastSeenMap();
    const rssiHistory = store.getRssiHistory();
    const now = Date.now();
    let changed = false;

    for (const key of Object.keys(lastSeenMap)) {
      if (now - lastSeenMap[key] > BEACON_TIMEOUT_MS) {
        logger.info(`[Timeout] Beacon stale, removing: ${key}`);
        delete rssiHistory[key];
        delete lastSeenMap[key];
        changed = true;
      }
    }
    return changed;
  }
}

module.exports = new TrackingService();
