-- ROVTrack database schema
-- All monetary values are stored as INTEGER cents to avoid floating-point errors.

-- Single user record
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- App-wide settings (single row)
CREATE TABLE IF NOT EXISTS settings (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  currency         TEXT NOT NULL DEFAULT 'USD',
  currency_symbol  TEXT NOT NULL DEFAULT '$',
  initial_balance  INTEGER NOT NULL DEFAULT 0,  -- stored in cents
  timezone         TEXT NOT NULL DEFAULT 'UTC',
  created_at       TEXT DEFAULT (datetime('now')),
  updated_at       TEXT DEFAULT (datetime('now'))
);

-- Work trips/contracts
CREATE TABLE IF NOT EXISTS trips (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  start_date  TEXT NOT NULL,
  end_date    TEXT,
  is_ongoing  INTEGER NOT NULL DEFAULT 0,
  daily_rate  INTEGER NOT NULL,   -- stored in cents
  allowance   INTEGER DEFAULT 0,  -- stored in cents
  currency    TEXT NOT NULL DEFAULT 'USD',
  notes       TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- Computed monthly income records (cached, rebuilt on trip edits)
CREATE TABLE IF NOT EXISTS monthly_income (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  year               INTEGER NOT NULL,
  month              INTEGER NOT NULL,
  total_working_days INTEGER NOT NULL DEFAULT 0,
  income_from_trips  INTEGER NOT NULL DEFAULT 0,  -- cents
  allowances         INTEGER NOT NULL DEFAULT 0,  -- cents
  total_income       INTEGER NOT NULL DEFAULT 0,  -- cents
  is_credited        INTEGER NOT NULL DEFAULT 0,
  credited_at        TEXT,
  created_at         TEXT DEFAULT (datetime('now')),
  updated_at         TEXT DEFAULT (datetime('now')),
  UNIQUE(year, month)
);

-- Financial transactions
CREATE TABLE IF NOT EXISTS transactions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  amount         INTEGER NOT NULL,  -- stored in cents
  type           TEXT NOT NULL CHECK(type IN ('income_credit','expense','withdrawal','adjustment')),
  category       TEXT NOT NULL,
  description    TEXT,
  date           TEXT NOT NULL,
  linked_trip_id INTEGER REFERENCES trips(id) ON DELETE SET NULL,
  created_at     TEXT DEFAULT (datetime('now')),
  updated_at     TEXT DEFAULT (datetime('now'))
);
