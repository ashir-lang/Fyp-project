const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let activePool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 2000,
});

let fallbackInitialized = false;
let initPromise = null;

async function initInMemoryPostgres() {
  if (fallbackInitialized) return activePool;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    console.warn('PostgreSQL not reachable on localhost:5432. Starting in-memory PostgreSQL (pg-mem) for demo...');
    const { newDb } = require('pg-mem');
    const mem = newDb();

    // Register uuid-ossp / jsonb helpers if needed
    mem.public.registerFunction({
      name: 'uuid_generate_v4',
      returns: mem.public.getType('text'),
      implementation: () => '00000000-0000-4000-8000-000000000000',
    });

    const adapter = mem.adapters.createPg();
    const memPool = new adapter.Pool();

    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

    const schemaSql = fs
      .readFileSync(schemaPath, 'utf8')
      .replace(/CREATE EXTENSION IF NOT EXISTS "uuid-ossp";/gi, '')
      .replace(/REFERENCES\s+\w+\([^)]+\)(\s+ON\s+DELETE\s+(CASCADE|SET\s+NULL))?/gi, '');
    const seedSql = fs
      .readFileSync(seedPath, 'utf8')
      .replace(/ON CONFLICT\s*(\([^)]+\))?\s*DO NOTHING/gi, '');

    await memPool.query(schemaSql);
    for (const stmt of seedSql.split(';')) {
      const trimmed = stmt.trim();
      if (!trimmed) continue;
      try {
        await memPool.query(trimmed);
      } catch (e) {
        if (e.code !== '23505') throw e;
      }
    }

    activePool = memPool;
    fallbackInitialized = true;
    console.log('In-memory PostgreSQL initialized with schema.sql and seed.sql.');
    return activePool;
  })();

  return initPromise;
}

async function query(text, params) {
  try {
    return await activePool.query(text, params);
  } catch (err) {
    if (!fallbackInitialized && (err.code === 'ECONNREFUSED' || err.name === 'AggregateError' || !err.code)) {
      await initInMemoryPostgres();
      return await activePool.query(text, params);
    }
    throw err;
  }
}

module.exports = {
  query,
  pool: {
    connect: async () => {
      try {
        return await activePool.connect();
      } catch (err) {
        if (!fallbackInitialized) {
          await initInMemoryPostgres();
          return await activePool.connect();
        }
        throw err;
      }
    },
    query,
    end: () => activePool.end(),
  },
};
