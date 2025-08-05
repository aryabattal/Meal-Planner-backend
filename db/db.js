const { Pool } = require('pg');
require('dotenv').config(); // Load .env config

const config = {
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  port: process.env.PG_PORT,
};

const pool = new Pool({
  ...config,
  password: String(process.env.PG_PASSWORD),
});

console.log('Database config is:', config);

module.exports = pool;
