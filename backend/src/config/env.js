require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  BEACON_TIMEOUT_MS: process.env.BEACON_TIMEOUT_MS || 60 * 1000,
  MAX_SAMPLES: process.env.MAX_SAMPLES || 6,
};
