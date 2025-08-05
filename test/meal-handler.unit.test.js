/* eslint-env jest */

// Early Error Detection with Each Commit (Using CI/CD)
//automated tests (unit tests)
// use jest to test

const mockQueryFn = jest
  .fn()
  .mockResolvedValue({ rows: [{ id: 1, name: 'test' }] });

jest.mock('pg');
jest.mock('../db/db', () => ({
  query: mockQueryFn,
}));

///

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

beforeEach(() => {
  jest.resetModules(); // Reset modules before each test
  jest.clearAllMocks(); // Clear all mocks before each test
});

beforeAll(() => {
  server = app.listen(4000); // Start the server before tests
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
});

describe('POST /meals', () => {
  beforeEach(() => {
    mockQueryFn.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          name: 'Salad',
          type: 'Vegetarian',
          ingredients: ['Lettuce', 'Tomato', 'Cucumber'],
          calories: 150,
        },
      ],
    });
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
});

describe('PUT /meals', () => {
  beforeEach(() => {
    mockQueryFn
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            name: 'Salad',
            type: 'Vegetarian',
            ingredients: ['Lettuce', 'Tomato', 'Cucumber'],
            calories: 150,
            image_url: null,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            name: 'Updated Salad',
            type: 'Vegan',
            ingredients: ['Lettuce', 'Tomato', 'Cucumber', 'Avocado'],
            calories: 200,
            image_url: null,
          },
        ],
      });
  });

  test('PUT /meals/:id - should update an existing meal', async () => {
    const updatedMeal = {
      name: 'Updated Salad',
      type: 'Vegan',
      ingredients: ['Lettuce', 'Tomato', 'Cucumber', 'Avocado'],
      calories: 200,
    };

    const response = await request(app).put('/meals/1').send(updatedMeal);
    expect(response.status).toBe(200);
    expect(response.body.name).toBe(updatedMeal.name);
  });
});

test('DELETE /meals/:id - should delete a meal', async () => {
  const response = await request(app).delete('/meals/1');
  expect(response.status).toBe(200);
  expect(response.body.message).toBe('Meal deleted');
});
