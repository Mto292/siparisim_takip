const espService = require('./esp.service');

exports.resetEsp = (req, res) => {
  const { esp_id } = req.params;
  const resetSuccess = espService.resetEsp(esp_id);
  
  if (resetSuccess) {
    res.json({ success: true, message: `ESP ${esp_id} reset` });
  } else {
    res.status(404).json({ success: false, message: 'Not connected' });
  }
};
