/**
 * routes/settings.js
 * Read/update the single app settings row (currency, symbol, initial balance, timezone).
 * initial_balance is dollars at the boundary, cents in DB.
 */

const express = require('express');
const { db } = require('../db/database');
const logger = require('../utils/logger');

const router = express.Router();

function toApiSettings(row) {
  return {
    id: row.id,
    currency: row.currency,
    currency_symbol: row.currency_symbol,
    initial_balance: row.initial_balance / 100,
    timezone: row.timezone,
    updated_at: row.updated_at,
  };
}

/** GET /api/settings */
router.get('/', (req, res) => {
  const row = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  if (!row) return res.status(404).json({ success: false, error: 'Settings not found' });
  res.json({ success: true, data: toApiSettings(row) });
});

/** PUT /api/settings */
router.put('/', (req, res) => {
  const row = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  if (!row) return res.status(404).json({ success: false, error: 'Settings not found' });

  const { currency, currency_symbol, initial_balance, timezone } = req.body || {};
  const balanceCents =
    initial_balance === undefined ? row.initial_balance : Math.round(Number(initial_balance) * 100);
  if (!Number.isFinite(balanceCents)) {
    return res.status(400).json({ success: false, error: 'Invalid initial balance' });
  }

  db.prepare(
    `UPDATE settings SET currency=?, currency_symbol=?, initial_balance=?, timezone=?, updated_at=datetime('now')
     WHERE id=?`
  ).run(
    currency || row.currency,
    currency_symbol || row.currency_symbol,
    balanceCents,
    timezone || row.timezone,
    row.id
  );
  logger.info('Settings updated');
  const updated = db.prepare('SELECT * FROM settings WHERE id = ?').get(row.id);
  res.json({ success: true, data: toApiSettings(updated) });
});

module.exports = router;
