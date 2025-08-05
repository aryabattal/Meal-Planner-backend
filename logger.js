const { LoggingWinston } = require('@google-cloud/logging-winston');
const winston = require('winston');

const transports = [new winston.transports.Console()];

// Only add Google Cloud Logging in production or if credentials are present
if (
  process.env.NODE_ENV === 'production' ||
  process.env.GOOGLE_APPLICATION_CREDENTIALS
) {
  transports.push(new LoggingWinston());
}

const logger = winston.createLogger({
  level: 'info',
  transports,
});

module.exports = logger;
