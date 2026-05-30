/**
 * IncomeExpenseBar.jsx
 * Grouped bar chart of income vs expenses over the last 6 months.
 */

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import ChartTooltip from './ChartTooltip';

export default function IncomeExpenseBar({ data = [], symbol = '$' }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="rgba(0,229,255,0.06)" vertical={false} />
        <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip cursor={{ fill: 'rgba(0,229,255,0.05)' }} content={<ChartTooltip symbol={symbol} />} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
        <Bar dataKey="income" name="Income" fill="#00e5ff" radius={[3, 3, 0, 0]} />
        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
