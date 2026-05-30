/**
 * routes/monthly.js
 * Read cached monthly income records and credit a month's salary.
 * Crediting marks the month and creates an income_credit transaction dated on
 * the payday (the 1st of the following month).
 */

const express = require('express');
const { db } = require('../db/database');
const { recalcMonthlyIncome } = require('../utils/balanceRecalculator');
const logger = require('../utils/logger');

const router = express.Router();

function toApiMonthly(row) {
  return {
    id: row.id,
    year: row.year,
    month: row.month,
    total_working_days: row.total_working_days,
    income_from_trips: row.income_from_trips / 100,
    allowances: row.allowances / 100,
    total_income: row.total_income / 100,
    is_credited: !!row.is_credited,
    credited_at: row.credited_at,
  };
}

/** GET /api/monthly */
router.get('/', (req, res) => {
  // Ensure records are fresh (ongoing trips advance daily).
  recalcMonthlyIncome(db);
  const rows = db.prepare('SELECT * FROM monthly_income ORDER BY year DESC, month DESC').all();
  res.json({ success: true, data: rows.map(toApiMonthly) });
});

/** POST /api/monthly/:year/:month/credit */
router.post('/:year/:month/credit', (req, res) => {
  const year = Number(req.params.year);
  const month = Number(req.params.month);
  if (!year || !month || month < 1 || month > 12) {
    return res.status(400).json({ success: false, error: 'Invalid year/month' });
  }

  const now = new Date();
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  // A month is payable only once its payday (1st of the following month) has passed,
  // i.e. the month is strictly before the current month.
  if (year > curY || (year === curY && month >= curM)) {
    return res.status(400).json({ success: false, error: 'This month is not payable yet' });
  }

  const record = db.prepare('SELECT * FROM monthly_income WHERE year = ? AND month = ?').get(year, month);
  if (!record) return res.status(404).json({ success: false, error: 'No income recorded for that month' });
  if (record.is_credited) return res.status(400).json({ success: false, error: 'Already credited' });
  if (record.total_income <= 0) return res.status(400).json({ success: false, error: 'Nothing to credit' });

  // Payday = 1st of the following month.
  const payYear = month === 12 ? year + 1 : year;
  const payMonth = month === 12 ? 1 : month + 1;
  const payDate = `${payYear}-${String(payMonth).padStart(2, '0')}-01`;
  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', {
    month: 'long', timeZone: 'UTC',
  });

  const credit = db.transaction(() => {
    db.prepare(
      `INSERT INTO transactions (amount, type, category, description, date)
       VALUES (?, 'income_credit', 'Salary', ?, ?)`
    ).run(record.total_income, `${monthName} ${year} salary`, payDate);
    db.prepare(
      `UPDATE monthly_income SET is_credited = 1, credited_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ?`
    ).run(record.id);
  });
  credit();

  logger.info(`Credited salary for ${year}-${month}`);
  const updated = db.prepare('SELECT * FROM monthly_income WHERE id = ?').get(record.id);
  res.json({ success: true, data: toApiMonthly(updated) });
});

module.exports = router;
