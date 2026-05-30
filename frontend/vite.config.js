/**
 * vite.config.js
 * React + Vite dev server. Proxies /api to the Express backend so httpOnly
 * cookies work without cross-origin issues during development.
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
