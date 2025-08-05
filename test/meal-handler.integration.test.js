/* eslint-env jest */

// Early Error Detection with Each Commit (Using CI/CD)
//automated tests (unit tests)
// use jest to test

require('dotenv').config(); // Load environment variables

const {
  getMeals,
  createMeal,
  updateMeal,
  deleteMeal,
} = require('../handlers/meal-handler');
const request = require('supertest');
const express = require('express');
const app = express();

// Middleware to parse JSON
app.use(express.json());

// Mock routes for testing
app.get('/meals', getMeals);
app.post('/meals', createMeal);
app.put('/meals/:id', updateMeal);
app.delete('/meals/:id', deleteMeal);

let server;
let createdMealId; // Variable to store the created meal ID

// Use a unique port for the test server
const TEST_PORT = 5000;

beforeAll(async () => {
  server = app.listen(TEST_PORT); // Start the server before tests
  // Ensure the meal exists before deleting
  const response = await request(app)
    .post('/meals')
    .send({
      name: 'Test Meal',
      type: 'Vegetarian',
      ingredients: ['Ingredient1', 'Ingredient2'],
      calories: 100,
    });
  createdMealId = response.body.id; // Capture the created meal ID
});

afterAll(() => {
  server.close(); // Close the server after tests
});

describe('Meal Handler Tests', () => {
  test('GET /meals - should return all meals', async () => {
    const response = await request(app).get('/meals');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  test('POST /meals - should create a new meal', async () => {
    const newMeal = {
      name: 'Salad',
      type: 'Vegetarian',
      ingredients: ['Lettuce', 'Tomato', 'Cucumber'], // Send ingredients as an array
      calories: 150,
    };
    const response = await request(app).post('/meals').send(newMeal);
    expect(response.status).toBe(201);
    expect(response.body.name).toBe(newMeal.name);
  });

  test('PUT /meals/:id - should update an existing meal', async () => {
    // Fix the ingredients field to be an array
    const updatedMeal = {
      name: 'Updated Salad',
      type: 'Vegan',
      ingredients: ['Lettuce', 'Tomato', 'Cucumber', 'Avocado'],
      calories: 200,
    };
    const response = await request(app)
      .put(`/meals/${createdMealId}`)
      .send(updatedMeal);
    expect(response.status).toBe(200);
    expect(response.body.name).toBe(updatedMeal.name);
  });

  test('DELETE /meals/:id - should delete a meal', async () => {
    const response = await request(app).delete(`/meals/${createdMealId}`);
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Meal deleted');
  });
});
