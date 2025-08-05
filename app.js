// app.js
const express = require('express');
const logger = require('./logger');

/**
 * Configures and returns an Express app.
 * @param {Object} dependencies - Dependencies to inject (e.g., routes, middleware).
 * @returns {Object} Configured Express app.
 */
function createApp(dependencies) {
  const app = express();
  const cors = require('cors');
  app.use(cors());
  app.use('/uploads', express.static('uploads'));

  // Set body size limit globally for JSON and urlencoded
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  // Multer/file upload routes should be registered before body parsers
  if (dependencies.mealPlanRoute) {
    app.use('/meal-plan', dependencies.mealPlanRoute);
    logger.info('Meal plan route registered');
  }

  // Log app startup
  logger.info('Express app initialized');

  // Register routes
  if (dependencies.mealRoute) {
    app.use('/meal', dependencies.mealRoute);
    logger.info('Meal route registered');
  }
  if (dependencies.mealPlanRoute) {
    app.use('/meal-plan', dependencies.mealPlanRoute);
    logger.info('Meal plan route registered');
  }

  if (dependencies.clientRoute) {
    app.use('/client', dependencies.clientRoute);
    logger.info('Client route registered');
  }

  // Error handler
  if (dependencies.errorHandler) {
    app.use(dependencies.errorHandler);
    logger.info('Error handler registered');
  }

  app.use('/health', (req, res) => {
    logger.info('Health check route hit');
    res.json('alive');
  });

  // 404 handler
  app.use((req, res) => {
    logger.warn('404 Not Found', { url: req.originalUrl });
    res.status(404).json({
      error: {
        message: 'Not Found',
      },
    });
  });
  return app;
}

module.exports = createApp;
