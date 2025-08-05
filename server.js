require('dotenv').config();
const createApp = require('./app');
const mealRoute = require('./routes/meal');
const mealPlanRoute = require('./routes/meal-plan');
const clientRoute = require('./routes/client');
const errorHandler = require('./error-handler');
const logger = require('./logger');

// Inject dependencies into the app
const app = createApp({
  mealRoute,
  mealPlanRoute,
  clientRoute,
  errorHandler,
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server is running on http://localhost:${PORT}`);
});
