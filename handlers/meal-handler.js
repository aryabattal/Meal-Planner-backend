const pool = require('../db/db');
const { publishMessage } = require('../pubsub');
const fs = require('fs');

// Get all meals
// Add image_url to SELECT * FROM meals
const getMeals = async (req, res) => {
  await pool
    .query('SELECT * FROM meals ORDER BY id')
    .then((result) => res.json(result.rows))
    .catch((err) => {
      res.status(500).json({ error: err.message });
    });
};

const getMealById = async (req, res) => {
  const { id } = req.params;
  const result = await pool
    .query('SELECT * FROM meals WHERE id = $1', [id])
    .then((res) => res?.rows[0])
    .catch((err) => {
      res.status(500).json({ error: err.message });
    });

  if (!result) {
    res.status(404).json({ error: 'Meal not found' });
    return;
  }

  res.json(result);
};

// Create a new meal
const createMeal = async (req, res) => {
  // Debug: log incoming file and body
  console.log('createMeal req.file:', req.file);
  console.log('createMeal req.body:', req.body);

  // Check if required fields are present
  const { name, type, ingredients, calories } = req.body;
  let image_url = null;

  // If a file was uploaded, get its path for image_url
  if (req.file) {
    image_url = req.file.path;
  }

  // Parse ingredients if sent as JSON string
  let parsedIngredients = ingredients;
  if (typeof ingredients === 'string') {
    try {
      parsedIngredients = JSON.parse(ingredients);
    } catch {
      parsedIngredients = ingredients.split(',').map((s) => s.trim());
    }
  }

  await pool
    .query(
      'INSERT INTO meals (name, type, ingredients, calories, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, type, parsedIngredients, calories, image_url]
    )
    .then((result) => {
      res.status(201).json(result.rows[0]);
      const msg = {
        event: 'created meal',
        name,
        type,
        // image_url is a path, do not log
      };
      publishMessage('meal', msg);
    })
    .catch((err) => {
      console.error('Error creating meal:', {
        message: err.message,
        stack: err.stack,
        query:
          'INSERT INTO meals (name, type, ingredients, calories, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        params: [name, type, parsedIngredients, calories, image_url],
      });
      res.status(500).json({ error: err.message });
    });
};

// Update an existing meal
const updateMeal = async (req, res) => {
  const { id } = req.params;
  // Fetch existing meal
  const existingResult = await pool.query('SELECT * FROM meals WHERE id = $1', [
    id,
  ]);
  if (existingResult.rows.length === 0) {
    return res.status(404).json({ error: 'Meal not found' });
  }
  const existing = existingResult.rows[0];

  // Use new value if provided, else existing
  const name = req.body.name !== undefined ? req.body.name : existing.name;
  const type = req.body.type !== undefined ? req.body.type : existing.type;
  let ingredients =
    req.body.ingredients !== undefined
      ? req.body.ingredients
      : existing.ingredients;
  const calories =
    req.body.calories !== undefined ? req.body.calories : existing.calories;
  // Always store the image_url with forward slashes
  let image_url = req.file
    ? req.file.path.replace(/\\/g, '/')
    : existing.image_url;

  // If a new image is uploaded, delete the old image file
  if (req.file && existing.image_url && fs.existsSync(existing.image_url)) {
    try {
      fs.unlinkSync(existing.image_url);
      console.log('Deleted old image file:', existing.image_url);
    } catch (err) {
      console.error(
        'Failed to delete old image file:',
        existing.image_url,
        err
      );
    }
  }

  // Parse ingredients if sent as JSON string
  if (typeof ingredients === 'string') {
    try {
      ingredients = JSON.parse(ingredients);
    } catch {
      ingredients = ingredients.split(',').map((s) => s.trim());
    }
  }

  const sql = `UPDATE meals SET name = $1, type = $2, ingredients = $3, calories = $4, image_url = $5 WHERE id = $6 RETURNING *`;
  const values = [name, type, ingredients, calories, image_url, id];

  await pool
    .query(sql, values)
    .then((result) => {
      res.json(result.rows[0]);
      const msg = {
        event: 'updated',
        id,
        name,
        type,
        ingredients,
        calories,
        image_url,
      };
      publishMessage('meal', msg);
    })
    .catch((error) => {
      console.error('Error updating meal:', {
        message: error.message,
        stack: error.stack,
        params: { id },
        payload: req.body,
      });
      res.status(500).json({ error: 'Internal server error' });
    });
};

// Delete a meal
const deleteMeal = async (req, res) => {
  const { id } = req.params;

  // Get the image_url before deleting
  let image_url = null;
  try {
    const result = await pool.query(
      'SELECT image_url FROM meals WHERE id = $1',
      [id]
    );
    if (result.rows.length > 0) {
      image_url = result.rows[0].image_url;
    }
  } catch (e) {
    console.error('Error fetching image_url before delete:', e);
  }

  await pool
    .query('DELETE FROM meals WHERE id = $1 RETURNING *', [id])
    .then((result) => {
      if (result.rows.length === 0) {
        // Save error message to messages table
        return res.status(404).json({ error: 'Meal not found' });
      }

      // Delete the image file if it exists
      if (image_url && fs.existsSync(image_url)) {
        try {
          fs.unlinkSync(image_url);
          console.log('Deleted image file:', image_url);
        } catch (err) {
          console.error('Failed to delete image file:', image_url, err);
        }
      }

      res.json({ message: 'Meal deleted' });
      const msg = {
        event: 'deleted',
        id,
      };
      publishMessage('meal', msg);
    })
    .catch((error) => {
      console.error('Error deleting meal:', {
        message: error.message,
        stack: error.stack,
        params: { id },
      });

      res.status(500).json({ error: 'Internal server error' });
    });
};

const getAllMessages = async (req, res) => {
  await pool
    .query(
      "SELECT * FROM messages WHERE topic = 'meal' ORDER BY timestamp DESC"
    )
    .then((result) => res.json(result.rows))
    .catch((err) => {
      res.status(500).json({ error: err.message });
    });
};

module.exports = {
  getMeals,
  getMealById,
  createMeal,
  updateMeal,
  deleteMeal,
  getAllMessages,
};
