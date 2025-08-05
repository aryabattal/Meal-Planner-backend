const express = require('express');
const router = express.Router();
const mealPlansController = require('../handlers/meal-plan-handler');
const cors = require('cors');
const authenticate = require('../handlers/auth-middleware');
require('../handlers/plan-event');

// All meal routes require authentication
router.use(authenticate);

// CORS middleware
router.use(
  cors({
    origin: '*', // Or specify your frontend URL for better security
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
//Get all meal plans for a client
router.get('/', mealPlansController.getAllMealPlansForClient);

// // Retrieve a specific meal plan by ID
router.get('/:id', mealPlansController.getMealPlanById);

// Create a new meal plan
router.post('/create', mealPlansController.createMealPlan);

// Update an existing meal plan by ID
router.put('/:id', mealPlansController.updateMealPlan);

// Delete a meal plan by ID
router.delete('/:id', mealPlansController.deleteMealPlan);

//Read the messages using subscription
router.get('/messages', mealPlansController.getAllMessages);

// Add meal to meal_plans (minimal version for button action)
router.post('/add', mealPlansController.addMealToMealPlan);

module.exports = router;
