/**
 * BalanceLine.jsx
 * Daily balance trend over the last 90 days.
 */

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import ChartTooltip from './ChartTooltip';

export default function BalanceLine({ data = [], symbol = '$' }) {
  const tickFmt = (d) => {
    try { return format(parseISO(d), 'd MMM'); } catch { return d; }
  };
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="rgba(0,229,255,0.06)" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={tickFmt}
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          minTickGap={28}
        />
        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip content={<ChartTooltip symbol={symbol} labelFormatter={tickFmt} />} />
        <Line type="monotone" dataKey="balance" name="Balance" stroke="#00e5ff" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
