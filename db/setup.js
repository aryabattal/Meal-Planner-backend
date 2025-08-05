const { Client } = require('pg');
const fs = require('fs');
require('dotenv').config(); // Load .env config

const dbName = process.env.PG_DATABASE || 'onboarding'; // Default database name

const createDatabase = async () => {
  // Always connect to the default 'postgres' database to create a new DB
  const client = new Client({
    host: process.env.PG_HOST,
    port: process.env.PG_PORT,
    user: process.env.PG_USER,
    password: String(process.env.PG_PASSWORD),
    database: 'postgres', // Connect to default DB for creation
  });

  await client
    .connect()
    .then(() => {
      return client.query(
        `SELECT 1 FROM pg_database WHERE datname='${dbName}'`
      );
    })
    .then((res) => {
      if (res.rowCount === 0) {
        return client.query(`CREATE DATABASE ${dbName}`).then(() => {
          console.log(`Database '${dbName}' created successfully.`);
        });
      } else {
        console.log(`Database '${dbName}' already exists.`);
      }
    })
    .catch((err) => {
      console.error('Error creating database:', err);
    })
    .finally(() => {
      return client.end();
    });
};
const createSchema = async () => {
  const client = new Client({
    host: process.env.PG_HOST,
    port: process.env.PG_PORT,
    user: process.env.PG_USER,
    password: String(process.env.PG_PASSWORD),
    database: dbName,
  });

  console.log('PostgreSQL Credentials:', {
    host: process.env.PG_HOST,
    port: process.env.PG_PORT,
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: dbName,
  });

  const schema = fs.readFileSync(__dirname + '/schema.sql', 'utf8');

  await client
    .connect()
    .then(() => {
      return client.query(schema);
    })
    .then(() => {
      console.log('Schema created successfully.');
    })
    .catch((err) => {
      console.error('Error creating schema:', err);
    })
    .finally(() => {
      return client.end();
    });
};

const setup = async () => {
  await createDatabase();
  await createSchema();
};

setup();
