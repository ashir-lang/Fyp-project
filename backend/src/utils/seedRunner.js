const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function initDatabase() {
  try {
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('Running schema.sql...');
    await pool.query(schemaSql);
    console.log('Schema created successfully.');

    console.log('Running seed.sql...');
    await pool.query(seedSql);
    console.log('Seed data inserted successfully.');
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDatabase();
