/**
 * tailwind.config.js
 * Ocean/sonar/status color tokens + HUD typography for the ROVTrack UI.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ocean: {
          void: '#010d15',
          deep: '#040f1c',
          mid: '#071828',
          surface: '#0a2035',
          border: '#0e2a3a',
        },
        sonar: {
          cyan: '#00e5ff',
          blue: '#0088cc',
          pulse: '#00ffcc',
        },
        status: {
          profit: '#22c55e',
          loss: '#ef4444',
          pending: '#f59e0b',
          neutral: '#64748b',
        },
      },
      fontFamily: {
        heading: ['Rajdhani', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      keyframes: {
        'sonar-ping': {
          '0%': { transform: 'scale(0.6)', opacity: '0.8' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'sonar-ping': 'sonar-ping 2.4s ease-out infinite',
        'fade-in': 'fade-in 0.6s ease-out forwards',
      },
    },
  },
  plugins: [],
};
