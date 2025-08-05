// Middleware to handle errors
const logger = require('./logger');
function errorHandler(err, req, res, next) {
  logger.error('Express error handler', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  // Pass the error to the next middleware if needed
  if (!res.headersSent) {
    res.status(err.status || 500).json({
      error: {
        message: err.message || 'Internal Server Error',
      },
    });
  } else {
    next(err);
  }
}
module.exports = errorHandler;
