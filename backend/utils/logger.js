/**
 * logger.js
 * Tiny logging utility wrapping console with a timestamp + level.
 * Used everywhere instead of raw console.log so output is consistent.
 */

function stamp() {
  return new Date().toISOString();
}

function format(level, args) {
  return [`[${stamp()}] [${level}]`, ...args];
}

const logger = {
  info(...args) {
    console.log(...format('INFO', args));
  },
  warn(...args) {
    console.warn(...format('WARN', args));
  },
  error(...args) {
    console.error(...format('ERROR', args));
  },
  debug(...args) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(...format('DEBUG', args));
    }
  },
};

module.exports = logger;
