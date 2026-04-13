const express = require('express');
const cors = require('cors');

const errorHandler = require('./middlewares/errorHandler');
const trackingRoutes = require('./modules/tracking/tracking.routes');
const beaconRoutes = require('./modules/beacon/beacon.routes');
const espRoutes = require('./modules/esp/esp.routes');

const app = express();

app.use(cors());
app.use(express.json());

// Main Routes
app.use('/api', trackingRoutes); // /api/state
app.use('/api', beaconRoutes);   // /api/whitelist
app.use('/api/esp', espRoutes);  // /api/esp/:esp_id/reset

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Centralized error handling
app.use(errorHandler);

module.exports = app;
