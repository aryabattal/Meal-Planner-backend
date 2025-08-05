const express = require('express');
const router = express.Router();
const mealsController = require('../handlers/meal-handler');
const authenticate = require('../handlers/auth-middleware');
const multer = require('multer');
const cors = require('cors');

// Use diskStorage to save files to disk and store file path in DB
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});
const upload = multer({ storage });
require('../handlers/meal-event');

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

// Retrieve all meals
router.get('/', mealsController.getMeals);

// Retrieve meals
router.get('/:id', mealsController.getMealById);

// Create a new meal (with file upload support)
router.post('/create', upload.single('image'), mealsController.createMeal);
// Update an existing meal by ID
router.put('/:id', upload.single('image'), mealsController.updateMeal);

// Delete a meal by ID
router.delete('/:id', mealsController.deleteMeal);

router.get('/messages', mealsController.getAllMessages);

module.exports = router;
