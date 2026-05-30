/**
 * seed.js
 * Populates the database with a demo user, settings, trips, and transactions,
 * then recalculates monthly income and auto-credits all fully-past months so the
 * opening balance reflects already-received salaries.
 *
 * Run with:  node db/seed.js   (or  npm run seed  from the repo root)
 *
 * Demo login -> username: pilot   password: password123
 */

const bcrypt = require('bcryptjs');
const { db } = require('./database');
const { recalcMonthlyIncome } = require('../utils/balanceRecalculator');
const logger = require('../utils/logger');

const DOLLARS = (n) => Math.round(n * 100); // -> cents

/** Date helpers (UTC). */
function todayUTC() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}
function ymd(d) {
  return d.toISOString().slice(0, 10);
}
function minusDays(n) {
  return ymd(new Date(todayUTC().getTime() - n * 86400000));
}
function minusMonths(m) {
  const d = todayUTC();
  return ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - m, d.getUTCDate())));
}
function minusWeeks(w) {
  return minusDays(w * 7);
}

function reset() {
  db.exec(`
    DELETE FROM transactions;
    DELETE FROM monthly_income;
    DELETE FROM trips;
    DELETE FROM settings;
    DELETE FROM users;
    DELETE FROM sqlite_sequence WHERE name IN ('transactions','monthly_income','trips','settings','users');
  `);
}

function seed() {
  logger.info('Seeding ROVTrack database...');
  reset();

  // --- User ---
  const hash = bcrypt.hashSync('password123', 12);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('pilot', hash);

  // --- Settings ---
  db.prepare(
    `INSERT INTO settings (currency, currency_symbol, initial_balance, timezone)
     VALUES ('USD', '$', ?, 'UTC')`
  ).run(DOLLARS(5000));

  // --- Trips ---
  const insertTrip = db.prepare(
    `INSERT INTO trips (title, start_date, end_date, is_ongoing, daily_rate, allowance, currency, notes)
     VALUES (@title, @start_date, @end_date, @is_ongoing, @daily_rate, @allowance, 'USD', @notes)`
  );

  insertTrip.run({
    title: 'Petrobras Deep Survey — Brazil',
    start_date: minusMonths(4),
    end_date: minusMonths(2),
    is_ongoing: 0,
    daily_rate: DOLLARS(520),
    allowance: DOLLARS(1200),
    notes: 'Deepwater pre-salt survey campaign.',
  });
  insertTrip.run({
    title: 'Shell Inspection — North Sea',
    start_date: minusMonths(3),
    end_date: minusWeeks(6),
    is_ongoing: 0,
    daily_rate: DOLLARS(480),
    allowance: DOLLARS(800),
    notes: 'Subsea asset integrity inspection.',
  });
  insertTrip.run({
    title: 'TotalEnergies Pipeline — Angola',
    start_date: minusWeeks(7),
    end_date: minusWeeks(2),
    is_ongoing: 0,
    daily_rate: DOLLARS(550),
    allowance: DOLLARS(1500),
    notes: 'Pipeline route survey and as-built.',
  });
  insertTrip.run({
    title: 'Aramco Subsea Ops — Saudi Arabia',
    start_date: minusDays(12),
    end_date: null,
    is_ongoing: 1,
    daily_rate: DOLLARS(600),
    allowance: DOLLARS(0),
    notes: 'Ongoing subsea operations support.',
  });

  // --- Transactions (expenses / withdrawals) ---
  const insertTxn = db.prepare(
    `INSERT INTO transactions (amount, type, category, description, date)
     VALUES (@amount, @type, @category, @description, @date)`
  );
  const expenses = [
    ['Travel', 850, 'expense', 'Flights to Brazil', minusMonths(4)],
    ['Accommodation', 1200, 'expense', 'Hotel pre-mobilization', minusMonths(4)],
    ['Equipment', 340, 'expense', 'PPE gear replacement', minusMonths(3)],
    ['Travel', 620, 'expense', 'Flights North Sea rotation', minusMonths(3)],
    ['Medical', 180, 'expense', 'Offshore medical certificate renewal', minusWeeks(7)],
    ['Visa & Documents', 420, 'expense', 'Angola visa processing', minusWeeks(7)],
    ['Food & Meals', 95, 'expense', 'Pre-departure meals', minusWeeks(6)],
    ['Communication', 65, 'expense', 'Satellite phone top-up', minusWeeks(3)],
    ['Tax', 2800, 'expense', 'Quarterly tax payment', minusMonths(2)],
    ['Insurance', 450, 'expense', 'Annual travel insurance', minusMonths(2)],
    ['Personal', 320, 'withdrawal', 'Personal withdrawal', minusWeeks(2)],
    ['Miscellaneous', 75, 'expense', 'Miscellaneous offshore supplies', minusDays(5)],
  ];
  for (const [category, amount, type, description, date] of expenses) {
    insertTxn.run({ amount: DOLLARS(amount), type, category, description, date });
  }

  // --- Recalculate monthly income from trips ---
  recalcMonthlyIncome(db);

  // --- Auto-credit all fully-past months (payday has passed) ---
  const now = new Date();
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  const months = db.prepare('SELECT * FROM monthly_income ORDER BY year, month').all();
  for (const m of months) {
    const payable = m.year < curY || (m.year === curY && m.month < curM);
    if (payable && m.total_income > 0 && !m.is_credited) {
      const payYear = m.month === 12 ? m.year + 1 : m.year;
      const payMonth = m.month === 12 ? 1 : m.month + 1;
      const payDate = `${payYear}-${String(payMonth).padStart(2, '0')}-01`;
      const monthName = new Date(Date.UTC(m.year, m.month - 1, 1)).toLocaleString('en-US', {
        month: 'long', timeZone: 'UTC',
      });
      insertTxn.run({
        amount: m.total_income,
        type: 'income_credit',
        category: 'Salary',
        description: `${monthName} ${m.year} salary`,
        date: payDate,
      });
      db.prepare('UPDATE monthly_income SET is_credited = 1, credited_at = datetime(\'now\') WHERE id = ?').run(m.id);
    }
  }

  logger.info('Seed complete. Login -> username: pilot  password: password123');
}

seed();
process.exit(0);
