const express = require('express');
const router = express.Router();
const beaconController = require('./beacon.controller');
const asyncWrapper = require('../../middlewares/asyncWrapper');

router.get('/whitelist', asyncWrapper(beaconController.getWhitelist));
router.post('/whitelist', asyncWrapper(beaconController.setWhitelist));

module.exports = router;
