/**
 * LoadingScreen.jsx
 * Full-screen boot screen: an SVG ROV silhouette, the ROVTrack wordmark, a thin
 * progress bar, and cycling status messages.
 */

import { useEffect, useState } from 'react';

const MESSAGES = [
  'Initializing navigation systems...',
  'Calibrating depth sensors...',
  'Establishing datalink...',
  'Loading mission data...',
  'All systems nominal.',
];

export default function LoadingScreen() {
  const [progress, setProgress] = useState(8);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const p = setInterval(() => setProgress((v) => Math.min(98, v + Math.random() * 18)), 350);
    const m = setInterval(() => setMsgIndex((i) => Math.min(MESSAGES.length - 1, i + 1)), 800);
    return () => { clearInterval(p); clearInterval(m); };
  }, []);

  return (
    <div className="fixed inset-0 z-[400] flex flex-col items-center justify-center bg-ocean-void">
      <svg width="120" height="80" viewBox="0 0 120 80" fill="none" className="mb-6">
        <rect x="28" y="26" width="64" height="30" rx="4" stroke="#00e5ff" strokeWidth="2" />
        <rect x="38" y="18" width="44" height="10" rx="2" stroke="#00e5ff" strokeWidth="2" />
        <circle cx="84" cy="41" r="5" stroke="#00e5ff" strokeWidth="2" />
        <circle cx="36" cy="62" r="6" stroke="#00e5ff" strokeWidth="2" />
        <circle cx="84" cy="62" r="6" stroke="#00e5ff" strokeWidth="2" />
        <line x1="22" y1="34" x2="22" y2="48" stroke="#00e5ff" strokeWidth="2" />
        <line x1="98" y1="34" x2="98" y2="48" stroke="#00e5ff" strokeWidth="2" />
      </svg>

      <h1 className="font-heading text-3xl font-semibold text-sonar-cyan" style={{ letterSpacing: '0.2em' }}>
        ROVTrack
      </h1>

      <div className="mt-6 h-px w-64 overflow-hidden bg-sonar-cyan/15">
        <div className="h-full bg-sonar-cyan transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
      </div>

      <p className="mt-4 font-mono text-xs text-status-neutral">{MESSAGES[msgIndex]}</p>
    </div>
  );
}
