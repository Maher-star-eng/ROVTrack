/**
 * routes/dashboard.js
 * Aggregated dashboard payload: KPIs, chart series, recent transactions, active trips.
 * All money returned in display dollars.
 */

const express = require('express');
const { db } = require('../db/database');
const {
  recalcMonthlyIncome, computeBalance, totalExpenses, totalAccumulatedIncome,
} = require('../utils/balanceRecalculator');
const { tripEarnedToDate, tripWorkingDays } = require('../utils/incomeCalculator');

const router = express.Router();

function monthLabel(year, month) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
}

/** GET /api/dashboard */
router.get('/', (req, res) => {
  recalcMonthlyIncome(db);

  const settings = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  const now = new Date();
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  const prevY = curM === 1 ? curY - 1 : curY;
  const prevM = curM === 1 ? 12 : curM - 1;

  const monthly = db.prepare('SELECT * FROM monthly_income').all();
  const findMonth = (y, m) => monthly.find((r) => r.year === y && r.month === m);

  const thisMonth = findMonth(curY, curM);
  const prevMonth = findMonth(prevY, prevM);

  // Pending = earned but not credited (current + uncredited months).
  const pendingCents = monthly
    .filter((r) => !r.is_credited)
    .reduce((s, r) => s + r.total_income, 0);

  const kpis = {
    current_balance: computeBalance(db) / 100,
    this_month_earnings: thisMonth ? thisMonth.total_income / 100 : 0,
    previous_month_paid: prevMonth ? prevMonth.total_income / 100 : 0,
    total_expenses: totalExpenses(db) / 100,
    net_profit: (totalAccumulatedIncome(db) - totalExpenses(db)) / 100,
    pending_income: pendingCents / 100,
    total_accumulated_income: totalAccumulatedIncome(db) / 100,
    active_trips: db.prepare('SELECT COUNT(*) AS c FROM trips WHERE is_ongoing = 1').get().c,
  };

  // --- Chart 1: Income vs Expenses (last 6 months) ---
  const incomeExpense = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(curY, curM - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const inc = findMonth(y, m);
    const expRow = db
      .prepare(
        `SELECT COALESCE(SUM(amount),0) AS total FROM transactions
         WHERE type IN ('expense','withdrawal') AND strftime('%Y',date)=? AND strftime('%m',date)=?`
      )
      .get(String(y), String(m).padStart(2, '0'));
    incomeExpense.push({
      month: `${monthLabel(y, m)} ${String(y).slice(2)}`,
      income: inc ? inc.total_income / 100 : 0,
      expenses: expRow.total / 100,
    });
  }

  // --- Chart 2: Balance trend (last 90 days, daily) ---
  const txns = db.prepare('SELECT amount, type, date FROM transactions').all();
  const initial = settings ? settings.initial_balance : 0;
  const balanceTrend = [];
  const today = new Date(Date.UTC(curY, now.getUTCMonth(), now.getUTCDate()));
  for (let i = 89; i >= 0; i--) {
    const day = new Date(today.getTime() - i * 86400000);
    const dayStr = day.toISOString().slice(0, 10);
    let bal = initial;
    for (const t of txns) {
      if (t.date.slice(0, 10) <= dayStr) {
        if (t.type === 'income_credit') bal += t.amount;
        else if (t.type === 'expense' || t.type === 'withdrawal') bal -= t.amount;
        else if (t.type === 'adjustment') bal += t.amount;
      }
    }
    balanceTrend.push({ date: dayStr, balance: bal / 100 });
  }

  // --- Chart 3: Expense breakdown (current month, by category) ---
  const breakdownRows = db
    .prepare(
      `SELECT category, COALESCE(SUM(amount),0) AS total FROM transactions
       WHERE type IN ('expense','withdrawal') AND strftime('%Y',date)=? AND strftime('%m',date)=?
       GROUP BY category ORDER BY total DESC`
    )
    .all(String(curY), String(curM).padStart(2, '0'));
  const expenseBreakdown = breakdownRows.map((r) => ({ category: r.category, amount: r.total / 100 }));

  // --- Recent transactions (last 10) ---
  const recent = db
    .prepare('SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT 10')
    .all()
    .map((r) => ({
      id: r.id,
      amount: r.amount / 100,
      type: r.type,
      category: r.category,
      description: r.description,
      date: r.date,
    }));

  // --- Active trips ---
  const activeTrips = db
    .prepare('SELECT * FROM trips WHERE is_ongoing = 1 ORDER BY start_date DESC')
    .all()
    .map((t) => ({
      id: t.id,
      title: t.title,
      start_date: t.start_date,
      daily_rate: t.daily_rate / 100,
      days_elapsed: tripWorkingDays(t),
      earned: tripEarnedToDate(t) / 100,
    }));

  // --- Salary alert (payable previous month, not yet credited) ---
  let salaryAlert = null;
  if (prevMonth && !prevMonth.is_credited && prevMonth.total_income > 0) {
    salaryAlert = {
      year: prevY,
      month: prevM,
      month_name: new Date(Date.UTC(prevY, prevM - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }),
      amount: prevMonth.total_income / 100,
    };
  }

  res.json({
    success: true,
    data: {
      currency_symbol: settings ? settings.currency_symbol : '$',
      kpis,
      charts: { incomeExpense, balanceTrend, expenseBreakdown },
      recentTransactions: recent,
      activeTrips,
      salaryAlert,
    },
  });
});

module.exports = router;
