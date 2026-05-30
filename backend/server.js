/**
 * server.js
 * Express entry point. Wires middleware, mounts routes, and protects everything
 * except /api/auth/login, /api/auth/setup and /api/auth/status with JWT auth.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { ensureSettings } = require('./db/database');
const { requireAuth } = require('./middleware/auth');
const logger = require('./utils/logger');

const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const transactionRoutes = require('./routes/transactions');
const monthlyRoutes = require('./routes/monthly');
const dashboardRoutes = require('./routes/dashboard');
const settingsRoutes = require('./routes/settings');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

ensureSettings();

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));

// Public auth routes
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/trips', requireAuth, tripRoutes);
app.use('/api/transactions', requireAuth, transactionRoutes);
app.use('/api/monthly', requireAuth, monthlyRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/settings', requireAuth, settingsRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

// 404 + error handling with the consistent response shape
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});
app.use((err, req, res, _next) => {
  logger.error('Unhandled error:', err.message);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  logger.info(`ROVTrack API listening on http://localhost:${PORT}`);
});

module.exports = app;
