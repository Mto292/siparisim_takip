const beaconService = require('./beacon.service');

exports.getWhitelist = (req, res) => {
  const whitelist = beaconService.getWhitelist();
  res.json(whitelist);
};

exports.setWhitelist = (req, res) => {
  const whitelist = req.body;
  if (!Array.isArray(whitelist)) {
    return res.status(400).json({ success: false, message: 'Invalid data format. Expected an array.' });
  }

  beaconService.setWhitelist(whitelist);
  res.json({ success: true, count: whitelist.length });
};
