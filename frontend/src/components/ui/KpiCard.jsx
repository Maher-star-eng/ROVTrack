/**
 * KpiCard.jsx
 * Glass KPI card with a count-up animation on mount/value-change and the
 * `.rov-near` glow while the ROV approaches the camera.
 */

import { useEffect, useRef, useState } from 'react';
import { useRovStore } from '../../store/rovStore';

/** Ease-out cubic count-up hook. */
function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef();

  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (target - from) * eased);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}

export default function KpiCard({ label, value, prefix = '', suffix = '', decimals = 2, accent = 'text-slate-100', icon: Icon }) {
  const rovState = useRovStore((s) => s.rovState);
  const animated = useCountUp(Number(value) || 0);

  const display =
    prefix +
    Math.abs(animated).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) +
    suffix;
  const sign = animated < 0 ? '-' : '';

  return (
    <div className={`glass-panel p-4 ${rovState === 'APPROACH' ? 'rov-near' : ''}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="label-text">{label}</span>
        {Icon && <Icon size={16} className="text-sonar-cyan/70" />}
      </div>
      <div className={`tabular font-heading text-2xl font-semibold ${accent}`}>
        {sign}
        {display}
      </div>
    </div>
  );
}
