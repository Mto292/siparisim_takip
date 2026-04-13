const trackingService = require('../tracking/tracking.service');
const beaconService = require('../beacon/beacon.service');
const espService = require('../esp/esp.service');
const store = require('../../shared/store');
const logger = require('../../utils/logger');

module.exports = (io) => {
  io.on('connection', socket => {
    logger.info('[IO] Frontend connected:', socket.id);
    
    socket.emit('state_update', trackingService.getState());
    socket.emit('whitelist_sync', beaconService.getWhitelist());

    // Komut iletimi: frontend → ESP32
    socket.on('send_to_esp', ({ target, json }) => {
      try {
        const payload = JSON.stringify(JSON.parse(json));
        const espConnections = store.getEspConnections();

        if (target === 'all') {
          let n = 0;
          for (const ws of espConnections.values()) {
            if (ws.readyState === 1) { ws.send(payload); n++; }
          }
          socket.emit('send_result', { success: true, message: `Sent to ${n} node(s)` });
        } else {
          const ws = espConnections.get(target);
          if (ws && ws.readyState === 1) {
            ws.send(payload);
            socket.emit('send_result', { success: true, message: `Sent to ${target}` });
          } else {
            socket.emit('send_result', { success: false, message: `${target} is offline` });
          }
        }
      } catch (e) {
        socket.emit('send_result', { success: false, message: 'Invalid JSON: ' + e.message });
      }
    });

    // Bağlantı sıfırlama
    socket.on('reset_esp', ({ esp_id }) => {
      const resetSuccess = espService.resetEsp(esp_id);
      if (resetSuccess) {
        socket.emit('reset_result', { success: true, message: `${esp_id} reset` });
      } else {
        socket.emit('reset_result', { success: false, message: `${esp_id} not connected` });
      }
    });

    // Whitelist güncelleme
    socket.on('set_whitelist', list => {
      beaconService.setWhitelist(list);
      io.emit('whitelist_sync', beaconService.getWhitelist());
      logger.info(`[Whitelist] Set via frontend: ${list.length} entries`);
    });

    socket.on('disconnect', () => logger.info('[IO] Frontend disconnected:', socket.id));
  });
};
