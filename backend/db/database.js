/**
 * database.js
 * Opens (and creates if needed) the SQLite database using Node's built-in
 * `node:sqlite` module — no native compilation required. A thin compatibility
 * shim adds `.pragma()` and a `.transaction()` helper so the rest of the code
 * reads like better-sqlite3.
 *
 * Exports the shared database connection used across the app.
 */

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const logger = require('../utils/logger');

const DB_PATH = path.join(__dirname, '..', 'rovtrack.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

const db = new DatabaseSync(DB_PATH);

/** better-sqlite3-style pragma helper. */
db.pragma = function pragma(statement) {
  return db.exec(`PRAGMA ${statement};`);
};

/**
 * better-sqlite3-style transaction wrapper: returns a function that runs `fn`
 * inside BEGIN/COMMIT, rolling back on error.
 */
db.transaction = function transaction(fn) {
  return function runInTransaction(...args) {
    db.exec('BEGIN');
    try {
      const result = fn(...args);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
};

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/** Apply the schema (idempotent — uses CREATE TABLE IF NOT EXISTS). */
function initSchema() {
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  logger.info('Database schema ensured at', DB_PATH);
}

/** Ensure exactly one settings row exists; returns it. */
function ensureSettings() {
  let settings = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  if (!settings) {
    db.prepare(
      `INSERT INTO settings (currency, currency_symbol, initial_balance, timezone)
       VALUES (@currency, @currency_symbol, @initial_balance, @timezone)`
    ).run({ currency: 'USD', currency_symbol: '$', initial_balance: 0, timezone: 'UTC' });
    settings = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  }
  return settings;
}

initSchema();

module.exports = { db, initSchema, ensureSettings, DB_PATH };
