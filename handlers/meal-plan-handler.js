const pool = require('../db/db');
const { publishMessage } = require('../pubsub');
const { BigQuery } = require('@google-cloud/bigquery');
const logger = require('../logger');
const bigquery = new BigQuery({ location: 'europe-west1' });

// Get all meal plans
const getAllMealPlans = async (req, res) => {
  await pool
    .query('SELECT * FROM meal_plans ORDER BY id')
    .then((result) => {
      logger.info('Fetched all meal plans', { count: result.rows.length });
      res.json(result.rows);
    })
    .catch((err) => {
      logger.error('Error getting meal plans', {
        message: err.message,
        stack: err.stack,
      });
      res.status(500).json({ error: 'Internal server error' });
    });
};

// Retrieve a specific meal plan by ID
const getMealPlanById = async (req, res) => {
  const { id } = req.params;

  await pool
    .query('SELECT * FROM meal_plans WHERE id = $1', [id])
    .then((result) => {
      if (result.rows.length === 0) {
        logger.warn('Meal plan not found', { id });
        return res.status(404).json({ error: 'Meal plan not found' });
      }
      logger.info('Fetched meal plan by ID', { id });
      res.json(result.rows[0]);
    })
    .catch((error) => {
      logger.error('Error retrieving meal plan', {
        message: error.message,
        stack: error.stack,
        params: { id },
      });
      res.status(500).json({ error: 'Internal server error' });
    });
};

// Create a new meal plan
const createMealPlan = async (req, res) => {
  const { meal_id, client_id, day_of_week, meal_type, week_start } = req.body;
  if (!meal_id || !client_id || !day_of_week || !meal_type || !week_start) {
    logger.warn('Missing fields in createMealPlan', {
      meal_id,
      client_id,
      day_of_week,
      meal_type,
      week_start,
    });
    return res.status(400).json({
      error:
        'All fields (meal_id, client_id, day_of_week, meal_type, week_start) are required',
    });
  }

  await pool
    .query(
      'INSERT INTO meal_plans (meal_id, client_id, day_of_week, meal_type, week_start) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [meal_id, client_id, day_of_week, meal_type, week_start]
    )
    .then((result) => {
      logger.info('Created meal plan', {
        meal_id,
        client_id,
        day_of_week,
        meal_type,
        week_start,
      });
      res.status(201).json(result.rows[0]);
    })
    .catch((error) => {
      logger.error('Error creating meal plan', {
        message: error.message,
        stack: error.stack,
        payload: { meal_id, client_id, day_of_week, meal_type, week_start },
      });
      res.status(500).json({ error: 'Internal server error' });
    });
  const msg = {
    event: 'created plan',
    meal_id,
    client_id,
    day_of_week,
    meal_type,
    week_start,
  };
  publishMessage('plan', msg);
};

// Update an existing meal plan
const updateMealPlan = async (req, res) => {
  const { id } = req.params;
  const { meal_id, client_id, day_of_week, meal_type, week_start } = req.body;
  if (!meal_id || !client_id || !day_of_week || !meal_type || !week_start) {
    logger.warn('Missing fields in updateMealPlan', {
      id,
      meal_id,
      client_id,
      day_of_week,
      meal_type,
      week_start,
    });
    return res.status(400).json({
      error:
        'All fields (meal_id, client_id, day_of_week, meal_type, week_start) are required',
    });
  }

  await pool
    .query(
      'UPDATE meal_plans SET meal_id = $1, client_id = $2, day_of_week = $3, meal_type = $4, week_start = $5 WHERE id = $6 RETURNING *',
      [meal_id, client_id, day_of_week, meal_type, week_start, id]
    )
    .then((result) => {
      if (result.rows.length === 0) {
        logger.warn('Meal plan not found for update', { id });
        return res.status(404).json({ error: 'Meal plan not found' });
      }
      logger.info('Updated meal plan', {
        id,
        meal_id,
        client_id,
        day_of_week,
        meal_type,
        week_start,
      });
      res.json(result.rows[0]);
    })
    .catch((error) => {
      logger.error('Error updating meal plan', {
        message: error.message,
        stack: error.stack,
        params: { id },
        payload: { meal_id, client_id, day_of_week, meal_type, week_start },
      });
      res.status(500).json({ error: 'Internal server error' });
    });
  const msg = {
    event: 'update plan',
    id,
    meal_id,
    client_id,
    day_of_week,
    meal_type,
    week_start,
  };
  publishMessage('plan', msg);
};

// Delete a meal plan
const deleteMealPlan = async (req, res) => {
  const { id } = req.params;

  let deletedPlan;
  await pool
    .query('DELETE FROM meal_plans WHERE id = $1 RETURNING *', [id])
    .then((result) => {
      if (result.rows.length === 0) {
        logger.warn('Meal plan not found for delete', { id });
        return res.status(404).json({ error: 'Meal plan not found' });
      }
      deletedPlan = result.rows[0];
      logger.info('Deleted meal plan', { id });
      res.json({ message: 'Meal plan deleted' });
    })
    .catch((error) => {
      logger.error('Error deleting meal plan', {
        message: error.message,
        stack: error.stack,
        params: { id },
      });
      res.status(500).json({ error: 'Internal server error' });
    });
  const msg = {
    event: 'delete plan',
    id,
    meal_id: deletedPlan?.meal_id,
    client_id: deletedPlan?.client_id,
    day_of_week: deletedPlan?.day_of_week,
    meal_type: deletedPlan?.meal_type,
    week_start: deletedPlan?.week_start,
  };
  publishMessage('plan', msg);
};

const getAllMessages = async (req, res) => {
  await bigquery
    .query({
      query: 'SELECT * FROM meal_plan_ds.messages ORDER BY received_at DESC',
    })
    .then(([rows]) => {
      logger.info('Fetched all plan messages from BigQuery', {
        count: rows.length,
      });
      res.json(rows);
    })
    .catch((err) => {
      logger.error('Error fetching plan messages from BigQuery', {
        message: err.message,
      });
      res.status(500).json({ error: err.message });
    });
};

const addMealToMealPlan = async (req, res) => {
  const { meal_id, client_id } = req.body;
  if (!meal_id || !client_id) {
    return res
      .status(400)
      .json({ error: 'meal_id and client_id are required' });
  }

  // Fetch meal_type from the meal table and only proceed if found
  try {
    const mealResult = await pool
      .query('SELECT type FROM meals WHERE id = $1', [meal_id])
      .then((result) => result?.rows[0]);

    if (!mealResult) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    const haveMeal = await pool
      .query(
        'SELECT count(meal_id) as counter FROM meal_plans WHERE meal_id = $1',
        [meal_id]
      )
      .then((result) => result?.rows[0].counter > 0);

    if (haveMeal) {
      res.status(200).json({ message: 'Meal already added!' });
      return;
    }

    // Get today's day of week as string
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const today = new Date();
    const day_of_week = days[today.getDay()];
    const week_start = today.toISOString().slice(0, 10);
    await pool.query(
      'INSERT INTO meal_plans (meal_id, client_id, day_of_week, meal_type, week_start) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [meal_id, client_id, day_of_week, mealResult.type, week_start]
    );
    res.status(201).json({ message: 'Meal added to your plan!' });
  } catch (err) {
    console.error('Failed to add meal to plan:', err);
    res.status(500).json({ error: 'Failed to add meal to plan' });
  }
};

// Get all meal plans for the authenticated client, including meal name
const getAllMealPlansForClient = async (req, res) => {
  const clientId = req.user.id;
  try {
    const result = await pool.query(
      `SELECT mp.*, m.name AS meal_name
       FROM meal_plans mp
       JOIN meals m ON mp.meal_id = m.id
       WHERE mp.client_id = $1
       ORDER BY mp.id`,
      [clientId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch meal plan' });
  }
};

module.exports = {
  getAllMealPlans,
  getAllMealPlansForClient,
  createMealPlan,
  getMealPlanById,
  updateMealPlan,
  deleteMealPlan,
  getAllMessages,
  addMealToMealPlan,
};
