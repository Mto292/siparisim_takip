const store = require('../../shared/store');
const trackingService = require('../tracking/tracking.service');
const beaconService = require('../beacon/beacon.service');
const logger = require('../../utils/logger');

module.exports = (wss, io) => {
  wss.on('connection', ws => {
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    let currentEspId = null;

    ws.on('message', raw => {
      try {
        const data = JSON.parse(raw);
        const espNodes = store.getEspNodes();
        const espConnections = store.getEspConnections();

        // ── type: connect ──────────────────────────────────────────────────────
        if (data.type === 'connect' && data.esp_id) {
          currentEspId = data.esp_id;
          espConnections.set(data.esp_id, ws);

          if (!espNodes[data.esp_id]) {
            espNodes[data.esp_id] = { isOnline: true, version: data.version || null, wifi_rssi: data.wifi_rssi ?? null, connectedAt: Date.now() };
          } else {
            espNodes[data.esp_id].isOnline    = true;
            espNodes[data.esp_id].version     = data.version || espNodes[data.esp_id].version;
            if (data.wifi_rssi !== undefined) espNodes[data.esp_id].wifi_rssi = data.wifi_rssi;
            espNodes[data.esp_id].connectedAt = Date.now();
          }

          logger.info(`[WS] Online: ${data.esp_id} v${data.version || '?'}`);

          io.emit('node_connected', { esp_id: data.esp_id, version: data.version || null, wifi_rssi: data.wifi_rssi ?? null });
          io.emit('state_update', trackingService.getState());

          // Mevcut whitelist'i hemen gönder
          const whitelist = beaconService.getWhitelist();
          if (whitelist.length > 0) {
            ws.send(JSON.stringify({ type: 'whitelist', macs: whitelist.map(b => b.mac) }));
          }
          return;
        }

        // ── type: rssi ─────────────────────────────────────────────────────────
        if (data.type === 'rssi' && data.esp_id && data.beacon && data.rssi !== undefined) {
          const { esp_id, beacon, rssi, version } = data;

          if (!espNodes[esp_id]) {
            espNodes[esp_id] = { isOnline: true, version: version || null, wifi_rssi: data.wifi_rssi ?? null, connectedAt: Date.now() };
          } else {
            espNodes[esp_id].isOnline = true;
          }
          if (currentEspId !== esp_id) {
            currentEspId = esp_id;
            espConnections.set(esp_id, ws);
          }
          if (version) espNodes[esp_id].version = version;
          if (data.wifi_rssi !== undefined) espNodes[esp_id].wifi_rssi = data.wifi_rssi;

          trackingService.addSample(esp_id, beacon, Number(rssi));
          io.emit('state_update', trackingService.getState());
        }

        // ── type: rssi_batch ───────────────────────────────────────────────────
        if (data.type === 'rssi_batch' && data.esp_id && Array.isArray(data.beacons)) {
          const { esp_id, version, wifi_rssi, beacons } = data;

          if (!espNodes[esp_id]) {
            espNodes[esp_id] = { isOnline: true, version: version || null, wifi_rssi: wifi_rssi ?? null, connectedAt: Date.now() };
          } else {
            espNodes[esp_id].isOnline = true;
          }
          if (currentEspId !== esp_id) {
            currentEspId = esp_id;
            espConnections.set(esp_id, ws);
          }
          if (version) espNodes[esp_id].version = version;
          if (wifi_rssi !== undefined) espNodes[esp_id].wifi_rssi = wifi_rssi;

          for (const entry of beacons) {
            if (entry.mac && entry.rssi !== undefined) {
              trackingService.addSample(esp_id, entry.mac, Number(entry.rssi));
            }
          }

          logger.info(`[WS] rssi_batch: ${esp_id} → ${beacons.length} beacon(s)`);
          io.emit('state_update', trackingService.getState());
        }

      } catch (e) {
        logger.error('[WS] Invalid JSON:', e.message);
      }
    });

    ws.on('close', () => {
      if (!currentEspId) return;
      const espConnections = store.getEspConnections();
      const espNodes = store.getEspNodes();

      if (espConnections.get(currentEspId) === ws) {
        logger.info(`[WS] Offline: ${currentEspId}`);
        espConnections.delete(currentEspId);
        if (espNodes[currentEspId]) espNodes[currentEspId].isOnline = false;
        io.emit('state_update', trackingService.getState());
      }
    });

    ws.on('error', e => logger.error('[WS Error]:', e.message));
  });
};
