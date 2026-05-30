/**
 * ChartTooltip.jsx
 * Shared glass-panel styled tooltip for the bar/line charts.
 */

import { money } from '../../utils/format';

export default function ChartTooltip({ active, payload, label, symbol = '$', labelFormatter }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="glass-panel px-3 py-2 text-xs">
      <div className="mb-1 text-status-neutral">{labelFormatter ? labelFormatter(label) : label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 tabular">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-slate-300">{entry.name}:</span>
          <span className="text-slate-100">{money(entry.value, symbol)}</span>
        </div>
      ))}
    </div>
  );
}
