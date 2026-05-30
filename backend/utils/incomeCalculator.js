/**
 * incomeCalculator.js
 * Core business logic: convert a set of trips into per-calendar-month income.
 *
 * Rules implemented:
 *  - working_days are inclusive of both start and end date
 *  - ongoing trips count days up to "today"
 *  - overlapping trips sum their daily rates on shared days
 *  - a trip's allowance is attributed entirely to the month it STARTS in
 *  - all money is handled in integer cents
 */

/** Parse an ISO date string (YYYY-MM-DD...) into a UTC-midnight Date. */
function toUTCDate(str) {
  const [y, m, d] = String(str).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Today at UTC midnight. */
function todayUTC() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

/** Add n days to a UTC date. */
function addDays(date, n) {
  return new Date(date.getTime() + n * 86400000);
}

/** YYYY-MM-DD for a UTC date. */
function ymd(date) {
  return date.toISOString().slice(0, 10);
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`;
}

/**
 * Compute monthly income records from trips.
 * @param {Array} trips - rows from the trips table (daily_rate/allowance in cents)
 * @param {Date} [now] - reference "today" (defaults to UTC today)
 * @returns {Array<{year, month, total_working_days, income_from_trips, allowances, total_income}>}
 */
function computeMonthlyIncome(trips, now = todayUTC()) {
  const months = new Map(); // 'y-m' -> { year, month, days:Set, income:cents, allowances:cents }

  const ensureMonth = (date) => {
    const key = monthKey(date);
    if (!months.has(key)) {
      months.set(key, {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        days: new Set(),
        income: 0,
        allowances: 0,
      });
    }
    return months.get(key);
  };

  for (const trip of trips) {
    const start = toUTCDate(trip.start_date);
    let end;
    if (trip.is_ongoing) {
      end = now;
    } else if (trip.end_date) {
      end = toUTCDate(trip.end_date);
    } else {
      end = start;
    }
    if (end < start) end = start;

    // Walk each day, inclusive, summing daily rates across overlapping trips.
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const entry = ensureMonth(day);
      entry.income += trip.daily_rate;
      entry.days.add(ymd(day));
    }

    // Allowance attributed entirely to the start month.
    const allowance = trip.allowance || 0;
    if (allowance) {
      ensureMonth(start).allowances += allowance;
    }
  }

  return Array.from(months.values())
    .map((m) => ({
      year: m.year,
      month: m.month,
      total_working_days: m.days.size,
      income_from_trips: m.income,
      allowances: m.allowances,
      total_income: m.income + m.allowances,
    }))
    .sort((a, b) => a.year - b.year || a.month - b.month);
}

/**
 * Earned income for one trip up to "now" (cents). Used for "active trip" display.
 */
function tripEarnedToDate(trip, now = todayUTC()) {
  const start = toUTCDate(trip.start_date);
  let end;
  if (trip.is_ongoing) end = now;
  else if (trip.end_date) end = toUTCDate(trip.end_date);
  else end = start;
  if (end < start) end = start;
  const days = Math.floor((end - start) / 86400000) + 1;
  return days * trip.daily_rate + (trip.allowance || 0);
}

/** Inclusive working-day count for a trip up to "now". */
function tripWorkingDays(trip, now = todayUTC()) {
  const start = toUTCDate(trip.start_date);
  let end;
  if (trip.is_ongoing) end = now;
  else if (trip.end_date) end = toUTCDate(trip.end_date);
  else end = start;
  if (end < start) end = start;
  return Math.floor((end - start) / 86400000) + 1;
}

module.exports = {
  computeMonthlyIncome,
  tripEarnedToDate,
  tripWorkingDays,
  toUTCDate,
  todayUTC,
  ymd,
  addDays,
};
