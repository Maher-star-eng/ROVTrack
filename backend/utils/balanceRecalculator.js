/**
 * balanceRecalculator.js
 * Rebuilds the cached monthly_income table from trips, and computes the
 * live current balance from settings + transactions.
 *
 * Money model (all integer cents):
 *   current_balance = initial_balance
 *       + Σ income_credit
 *       − Σ expense
 *       − Σ withdrawal
 *       + Σ adjustment   (adjustment amounts may be negative)
 *
 * Earned income lives in monthly_income (cached). It enters the balance only
 * when credited (a "Credit Salary" action creates an income_credit transaction).
 */

const { computeMonthlyIncome, todayUTC } = require('./incomeCalculator');
const logger = require('./logger');

/**
 * Recompute monthly_income from all trips, preserving credited flags
 * for months that still exist.
 * @param {import('better-sqlite3').Database} db
 */
function recalcMonthlyIncome(db) {
  const trips = db.prepare('SELECT * FROM trips').all();
  const records = computeMonthlyIncome(trips, todayUTC());

  // Snapshot existing credited state keyed by year-month.
  const existing = db.prepare('SELECT * FROM monthly_income').all();
  const creditedMap = new Map();
  for (const row of existing) {
    creditedMap.set(`${row.year}-${row.month}`, {
      is_credited: row.is_credited,
      credited_at: row.credited_at,
    });
  }

  const rebuild = db.transaction(() => {
    // Remove months that no longer carry any income (e.g. trip deleted),
    // but keep a month if it was credited (its income_credit transaction stands).
    const keep = new Set(records.map((r) => `${r.year}-${r.month}`));
    for (const row of existing) {
      const key = `${row.year}-${row.month}`;
      if (!keep.has(key) && !row.is_credited) {
        db.prepare('DELETE FROM monthly_income WHERE id = ?').run(row.id);
      }
    }

    const upsert = db.prepare(`
      INSERT INTO monthly_income
        (year, month, total_working_days, income_from_trips, allowances, total_income, is_credited, credited_at, updated_at)
      VALUES
        (@year, @month, @total_working_days, @income_from_trips, @allowances, @total_income, @is_credited, @credited_at, datetime('now'))
      ON CONFLICT(year, month) DO UPDATE SET
        total_working_days = excluded.total_working_days,
        income_from_trips  = excluded.income_from_trips,
        allowances         = excluded.allowances,
        total_income       = excluded.total_income,
        updated_at         = datetime('now')
    `);

    for (const r of records) {
      const prior = creditedMap.get(`${r.year}-${r.month}`);
      upsert.run({
        ...r,
        is_credited: prior ? prior.is_credited : 0,
        credited_at: prior ? prior.credited_at : null,
      });
    }
  });

  rebuild();
  logger.info(`Recalculated monthly income: ${records.length} month record(s).`);
  return records;
}

/**
 * Compute the live current balance in cents.
 * @param {import('better-sqlite3').Database} db
 */
function computeBalance(db) {
  const settings = db.prepare('SELECT * FROM settings ORDER BY id LIMIT 1').get();
  const initial = settings ? settings.initial_balance : 0;

  const sums = db
    .prepare(
      `SELECT type, COALESCE(SUM(amount), 0) AS total
       FROM transactions GROUP BY type`
    )
    .all();

  let balance = initial;
  for (const row of sums) {
    if (row.type === 'income_credit') balance += row.total;
    else if (row.type === 'expense') balance -= row.total;
    else if (row.type === 'withdrawal') balance -= row.total;
    else if (row.type === 'adjustment') balance += row.total;
  }
  return balance;
}

/** Total expenses (expense + withdrawal) in cents. */
function totalExpenses(db) {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions WHERE type IN ('expense','withdrawal')`
    )
    .get();
  return row.total;
}

/** Total accumulated income across all monthly records, in cents. */
function totalAccumulatedIncome(db) {
  const row = db
    .prepare('SELECT COALESCE(SUM(total_income), 0) AS total FROM monthly_income')
    .get();
  return row.total;
}

module.exports = {
  recalcMonthlyIncome,
  computeBalance,
  totalExpenses,
  totalAccumulatedIncome,
};
