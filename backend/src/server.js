const http = require('http');
const { Server } = require('socket.io');
const { WebSocketServer } = require('ws');
const app = require('./app');
const env = require('./config/env');
const logger = require('./utils/logger');
const trackingService = require('./modules/tracking/tracking.service');

// Socket handlers
const setupEspSocket = require('./modules/esp/esp.socket');
const setupFrontendSocket = require('./modules/frontend/frontend.socket');

const server = http.createServer(app);

// ─── WebSockets Setup ─────────────────────────────────────────────────────────
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });
const wss = new WebSocketServer({ noServer: true });

// Attach handlers
setupFrontendSocket(io);
setupEspSocket(wss, io);

// ─── HTTP → WS Upgrade ───────────────────────────────────────────────────────
server.on('upgrade', (req, socket, head) => {
  if (req.url === '/esp32') {
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  }
});

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
// WebSocket Heartbeat
setInterval(() => {
  wss.clients.forEach(ws => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 5000);

// Stale beacon cleanup
setInterval(() => {
  const changed = trackingService.cleanupStaleBeacons();
  if (changed) {
    io.emit('state_update', trackingService.getState());
  }
}, 30 * 1000);

// ─── Start Server ─────────────────────────────────────────────────────────────
server.listen(env.PORT, () => {
  logger.info(`\nBackend running on :${env.PORT}`);
  logger.info(`  Frontend  → http://localhost:${env.PORT}`);
  logger.info(`  ESP32     → ws://localhost:${env.PORT}/esp32`);
  logger.info(`  State API → http://localhost:${env.PORT}/api/state\n`);
});
