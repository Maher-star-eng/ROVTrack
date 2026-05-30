/**
 * routes/auth.js
 * Single-user authentication: one-time setup, login, logout, and status.
 * Passwords hashed with bcrypt (12 rounds). JWT delivered via httpOnly cookie.
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db/database');
const { signToken, cookieOptions, requireAuth } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();
const SALT_ROUNDS = 12;

/** Whether a user account already exists. */
function userExists() {
  const row = db.prepare('SELECT COUNT(*) AS c FROM users').get();
  return row.c > 0;
}

/** GET /api/auth/status — public; tells the client whether setup is needed + if logged in. */
router.get('/status', (req, res) => {
  let authenticated = false;
  try {
    const token = req.cookies && req.cookies.token;
    if (token) {
      require('jsonwebtoken').verify(token, require('../middleware/auth').JWT_SECRET);
      authenticated = true;
    }
  } catch (_) {
    authenticated = false;
  }
  res.json({ success: true, data: { needsSetup: !userExists(), authenticated } });
});

/** POST /api/auth/setup — first launch: create the user + settings. */
router.post('/setup', (req, res) => {
  try {
    if (userExists()) {
      return res.status(400).json({ success: false, error: 'Setup already completed' });
    }
    const { username, password, initialBalance, currency, currencySymbol } = req.body || {};
    if (!username || String(username).trim().length < 3) {
      return res.status(400).json({ success: false, error: 'Username must be at least 3 characters' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters' });
    }
    const balanceCents = Math.round(Number(initialBalance || 0) * 100);
    if (!Number.isFinite(balanceCents)) {
      return res.status(400).json({ success: false, error: 'Invalid initial balance' });
    }

    const hash = bcrypt.hashSync(String(password), SALT_ROUNDS);
    const result = db
      .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
      .run(String(username).trim(), hash);

    // Ensure a single settings row reflects the chosen values.
    const existing = db.prepare('SELECT id FROM settings ORDER BY id LIMIT 1').get();
    if (existing) {
      db.prepare(
        `UPDATE settings SET currency = ?, currency_symbol = ?, initial_balance = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(currency || 'USD', currencySymbol || '$', balanceCents, existing.id);
    } else {
      db.prepare(
        `INSERT INTO settings (currency, currency_symbol, initial_balance, timezone) VALUES (?, ?, ?, 'UTC')`
      ).run(currency || 'USD', currencySymbol || '$', balanceCents);
    }

    const token = signToken(result.lastInsertRowid);
    res.cookie('token', token, cookieOptions());
    logger.info('Initial setup completed for user', username);
    res.json({ success: true, data: { username: String(username).trim() } });
  } catch (err) {
    logger.error('Setup error:', err.message);
    res.status(500).json({ success: false, error: 'Setup failed' });
  }
});

/** POST /api/auth/login */
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password are required' });
    }
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim());
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    const token = signToken(user.id);
    res.cookie('token', token, cookieOptions());
    res.json({ success: true, data: { username: user.username } });
  } catch (err) {
    logger.error('Login error:', err.message);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

/** POST /api/auth/logout */
router.post('/logout', (req, res) => {
  res.clearCookie('token', { ...cookieOptions(), maxAge: undefined });
  res.json({ success: true, data: { loggedOut: true } });
});

/** GET /api/auth/me — protected; returns the current user. */
router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(404).json({ success: false, error: 'User not found' });
  res.json({ success: true, data: user });
});

module.exports = router;
