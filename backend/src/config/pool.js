require('dotenv').config();
const { Pool } = require('pg');

/**
 * Shared PostgreSQL connection pool.
 * All controllers and services should import this instead of creating new pg.Client() per request.
 *
 * BUGFIX: Replaces the pattern of `new pg.Client()` per request which leaks connections on errors
 * and creates excessive connection overhead under load.
 */
const pool = new Pool({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 20,                  // maximum number of connections in the pool
  idleTimeoutMillis: 30000, // close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // fail if cannot connect within 2 seconds
});

pool.on('error', (err) => {
  console.error('[Pool] Unexpected error on idle client:', err.message);
});

module.exports = pool;
