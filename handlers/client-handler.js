const pool = require('../db/db');
const jwt = require('jsonwebtoken');
const logger = require('../logger');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// Login handler
const login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    logger.warn('Login attempt with missing credentials');
    return res
      .status(400)
      .json({ error: 'Username and password are required' });
  }

  await pool
    .query('SELECT * FROM clients WHERE username = $1', [username])
    .then((result) => {
      if (result.rows.length === 0) {
        logger.warn('Login failed: user not found', { username });
        return res.status(404).json({ error: 'User not found' });
      }
      const client = result.rows[0];
      if (client.password !== password) {
        logger.warn('Login failed: wrong password', { username });
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      if (client.token && client.token.trim() !== '') {
        return new Promise((resolve, reject) => {
          jwt.verify(client.token, JWT_SECRET, (err, decoded) => {
            logger.info('JWT verify callback', { username, err, decoded });
            if (err) {
              reject(err);
            } else {
              resolve(decoded);
            }
          });
        })
          .then((decoded) => {
            logger.info('Login: returning existing token', {
              username,
              decoded,
            });
            res.json({ accessToken: client.token });
            return; // Ensure no further code runs
          })
          .catch((e) => {
            logger.warn(
              'Login: existing token invalid or expired, issuing new',
              { username, error: e.message }
            );
            // Continue to issue new token below
            const accessToken = jwt.sign(
              { id: client.id, username },
              JWT_SECRET,
              {
                expiresIn: '365d', // Valid always (1 year)
              }
            );
            pool
              .query('UPDATE clients SET token = $1 WHERE id = $2', [
                accessToken,
                client.id,
              ])
              .then(() => {
                logger.info('Login: issued new token', { username });
                res.json({ accessToken });
              })
              .catch((err) => {
                logger.error('Login error (update token)', {
                  error: err.message,
                });
                res.status(500).json({ error: 'Internal server error' });
              });
            return; // Ensure no further code runs
          });
      }
      const accessToken = jwt.sign({ id: client.id, username }, JWT_SECRET, {
        expiresIn: '365d', // Valid always (1 year)
      });
      pool
        .query('UPDATE clients SET token = $1 WHERE id = $2', [
          accessToken,
          client.id,
        ])
        .then(() => {
          logger.info('Login: issued new token', { username });
          return res.json({ accessToken });
        })
        .catch((err) => {
          logger.error('Login error (update token)', { error: err.message });
          return res.status(500).json({ error: 'Internal server error' });
        });
    })
    .catch((err) => {
      logger.error('Login error', { error: err.message });
      return res.status(500).json({ error: 'Internal server error' });
    });
};

// Signup handler
const signup = async (req, res) => {
  const { name, username, password } = req.body;
  if (!name || !username || !password) {
    logger.warn('Signup attempt with missing fields');
    return res
      .status(400)
      .json({ error: 'Name, username, and password are required' });
  }
  await pool
    .query('SELECT * FROM clients WHERE username = $1', [username])
    .then((exists) => {
      if (exists.rows.length > 0) {
        logger.warn('Signup failed: username already exists', { username });
        return res.status(409).json({ error: 'Username already exists' });
      }
      pool
        .query(
          'INSERT INTO clients (name, username, password, token) VALUES ($1, $2, $3, $4) RETURNING *',
          [name, username, password, '']
        )
        .then((result) => {
          logger.info('Signup successful', { username });
          res.status(201).json({
            message: 'Signup successful',
            client: { id: result.rows[0].id, name, username },
          });
        })
        .catch((err) => {
          logger.error('Signup error (insert)', { error: err.message });
          res.status(500).json({ error: 'Internal server error' });
        });
    })
    .catch((err) => {
      logger.error('Signup error', { error: err.message });
      res.status(500).json({ error: 'Internal server error' });
    });
};

module.exports = { login, signup };
