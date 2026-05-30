/**
 * format.js
 * Display helpers for money and dates used across pages.
 */

import { format, parseISO } from 'date-fns';

/** Format a number as currency with the app symbol and fixed decimals. */
export function money(value, symbol = '$') {
  const n = Number(value || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}${symbol}${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Short date, e.g. "12 Jun 2026". */
export function shortDate(iso) {
  if (!iso) return '—';
  try {
    return format(parseISO(String(iso).slice(0, 10)), 'dd MMM yyyy');
  } catch {
    return String(iso);
  }
}

/** Month + year, e.g. "June 2026". */
export function monthYear(year, month) {
  try {
    return format(new Date(Date.UTC(year, month - 1, 1)), 'MMMM yyyy');
  } catch {
    return `${month}/${year}`;
  }
}

/** Color class for a transaction type. */
export function txnColor(type) {
  if (type === 'income_credit') return 'text-status-profit';
  if (type === 'adjustment') return 'text-sonar-cyan';
  return 'text-status-loss';
}

/** Signed prefix for a transaction amount. */
export function txnSign(type) {
  if (type === 'income_credit') return '+';
  if (type === 'adjustment') return '±';
  return '-';
}
