/**
 * routes/reports.js
 * Full financial summary for PDF/Excel export (trips, monthly income, transactions,
 * expense breakdown, and KPI summary). All money in display dollars.
 */

const express = require('express');
const { db } = require('../db/database');
const {
  recalcMonthlyIncome, computeBalance, totalExpenses, totalAccumulatedIncome,
} = require('../utils/balanceRecalculator');
const { tripWorkingDays, tripEarnedToDate } = require('../utils/incomeCalculator');

const router = express.Router();

/** GET /api/reports/summary */
router.get('/summary', (req, res) => {
  recalcMonthlyIncome(db);
  const settings = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();

  const trips = db
    .prepare('SELECT * FROM trips ORDER BY start_date DESC')
    .all()
    .map((t) => ({
      title: t.title,
      start_date: t.start_date,
      end_date: t.end_date,
      status: t.is_ongoing ? 'Ongoing' : 'Completed',
      daily_rate: t.daily_rate / 100,
      allowance: (t.allowance || 0) / 100,
      working_days: tripWorkingDays(t),
      total: tripEarnedToDate(t) / 100,
    }));

  const monthly = db
    .prepare('SELECT * FROM monthly_income ORDER BY year DESC, month DESC')
    .all()
    .map((m) => ({
      year: m.year,
      month: m.month,
      month_name: new Date(Date.UTC(m.year, m.month - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }),
      total_working_days: m.total_working_days,
      income_from_trips: m.income_from_trips / 100,
      allowances: m.allowances / 100,
      total_income: m.total_income / 100,
      is_credited: !!m.is_credited,
    }));

  const transactions = db
    .prepare('SELECT * FROM transactions ORDER BY date DESC, id DESC')
    .all()
    .map((r) => ({
      date: r.date,
      type: r.type,
      category: r.category,
      description: r.description,
      amount: r.amount / 100,
    }));

  const expenseBreakdown = db
    .prepare(
      `SELECT category, COALESCE(SUM(amount),0) AS total FROM transactions
       WHERE type IN ('expense','withdrawal') GROUP BY category ORDER BY total DESC`
    )
    .all()
    .map((r) => ({ category: r.category, amount: r.total / 100 }));

  const summary = {
    current_balance: computeBalance(db) / 100,
    total_accumulated_income: totalAccumulatedIncome(db) / 100,
    total_expenses: totalExpenses(db) / 100,
    net_profit: (totalAccumulatedIncome(db) - totalExpenses(db)) / 100,
    trip_count: trips.length,
  };

  res.json({
    success: true,
    data: {
      currency: settings ? settings.currency : 'USD',
      currency_symbol: settings ? settings.currency_symbol : '$',
      generated_at: new Date().toISOString(),
      summary,
      trips,
      monthly,
      transactions,
      expenseBreakdown,
    },
  });
});

module.exports = router;
