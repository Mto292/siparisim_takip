const trackingService = require('./tracking.service');

exports.getState = (req, res) => {
  const state = trackingService.getState();
  res.json(state);
};
