const express = require('express');
const router = express.Router();
const trackingController = require('./tracking.controller');
const asyncWrapper = require('../../middlewares/asyncWrapper');

router.get('/state', asyncWrapper(trackingController.getState));

module.exports = router;
