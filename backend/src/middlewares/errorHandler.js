const logger = require('../utils/logger');

// Central Error Handler Middleware
const errorHandler = (err, req, res, next) => {
  logger.error(err.message, err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
};

module.exports = errorHandler;
