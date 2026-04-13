const express = require('express');
const router = express.Router();
const espController = require('./esp.controller');
const asyncWrapper = require('../../middlewares/asyncWrapper');

router.post('/:esp_id/reset', asyncWrapper(espController.resetEsp));

module.exports = router;
