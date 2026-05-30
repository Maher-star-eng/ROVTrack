/**
 * routes/transactions.js
 * CRUD for financial transactions with optional filters (month/year/type/category).
 * Money is dollars at the boundary, cents in DB. Balance is computed live, so no
 * stored balance needs updating — but deletes/edits naturally change the live total.
 */

const express = require('express');
const { db } = require('../db/database');
const logger = require('../utils/logger');

const router = express.Router();

const TYPES = ['income_credit', 'expense', 'withdrawal', 'adjustment'];
const CATEGORIES = [
  'Accommodation', 'Travel', 'Equipment', 'Food & Meals', 'Communication',
  'Medical', 'Visa & Documents', 'Insurance', 'Tax', 'Personal',
  'Miscellaneous', 'Salary', 'Adjustment',
];

function toApiTxn(row) {
  return {
    id: row.id,
    amount: row.amount / 100,
    type: row.type,
    category: row.category,
    description: row.description,
    date: row.date,
    linked_trip_id: row.linked_trip_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function parseTxnBody(body) {
  const { amount, type, category, description, date, linked_trip_id } = body || {};
  if (!TYPES.includes(type)) return { error: 'Invalid transaction type' };
  if (!category || !String(category).trim()) return { error: 'Category is required' };
  if (!date) return { error: 'Date is required' };
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isFinite(cents)) return { error: 'Amount must be a number' };
  if (type !== 'adjustment' && cents <= 0) return { error: 'Amount must be greater than zero' };
  return {
    value: {
      amount: cents,
      type,
      category: String(category).trim(),
      description: description ? String(description) : null,
      date: String(date).slice(0, 10),
      linked_trip_id: linked_trip_id || null,
    },
  };
}

/** GET /api/transactions?month=&year=&type=&category= */
router.get('/', (req, res) => {
  const { month, year, type, category } = req.query;
  const clauses = [];
  const params = {};
  if (year) {
    clauses.push("strftime('%Y', date) = @year");
    params.year = String(year);
  }
  if (month) {
    clauses.push("strftime('%m', date) = @month");
    params.month = String(month).padStart(2, '0');
  }
  if (type) {
    clauses.push('type = @type');
    params.type = type;
  }
  if (category) {
    clauses.push('category = @category');
    params.category = category;
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM transactions ${where} ORDER BY date DESC, id DESC`)
    .all(params);
  res.json({ success: true, data: rows.map(toApiTxn) });
});

/** GET /api/transactions/categories — list of allowed expense categories. */
router.get('/categories', (req, res) => {
  res.json({ success: true, data: CATEGORIES });
});

/** POST /api/transactions */
router.post('/', (req, res) => {
  const parsed = parseTxnBody(req.body);
  if (parsed.error) return res.status(400).json({ success: false, error: parsed.error });
  const result = db
    .prepare(
      `INSERT INTO transactions (amount, type, category, description, date, linked_trip_id)
       VALUES (@amount, @type, @category, @description, @date, @linked_trip_id)`
    )
    .run(parsed.value);
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid);
  logger.info('Transaction created:', parsed.value.type, parsed.value.category);
  res.json({ success: true, data: toApiTxn(row) });
});

/** PUT /api/transactions/:id */
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ success: false, error: 'Transaction not found' });
  const parsed = parseTxnBody(req.body);
  if (parsed.error) return res.status(400).json({ success: false, error: parsed.error });
  db.prepare(
    `UPDATE transactions SET amount=@amount, type=@type, category=@category, description=@description,
       date=@date, linked_trip_id=@linked_trip_id, updated_at=datetime('now') WHERE id=@id`
  ).run({ ...parsed.value, id: existing.id });
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(existing.id);
  res.json({ success: true, data: toApiTxn(row) });
});

/** DELETE /api/transactions/:id */
router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ success: false, error: 'Transaction not found' });
  db.prepare('DELETE FROM transactions WHERE id = ?').run(existing.id);
  res.json({ success: true, data: { id: existing.id } });
});

module.exports = router;
