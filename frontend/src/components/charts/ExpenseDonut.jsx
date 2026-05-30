/**
 * ExpenseDonut.jsx
 * Donut chart of expense breakdown by category for the current month.
 */

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { money } from '../../utils/format';

const COLORS = ['#00e5ff', '#0088cc', '#00ffcc', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#64748b', '#38bdf8', '#fb7185', '#facc15'];

export default function ExpenseDonut({ data = [], symbol = '$' }) {
  if (!data.length) {
    return <div className="flex h-[240px] items-center justify-center text-sm text-status-neutral">No expenses this month</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
          {data.map((entry, i) => (
            <Cell key={entry.category} fill={COLORS[i % COLORS.length]} stroke="rgba(0,0,0,0.3)" />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name) => [money(value, symbol), name]}
          contentStyle={{ background: 'rgba(4,10,22,0.92)', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 12, fontSize: 12 }}
          labelStyle={{ color: '#cbd5e1' }}
        />
        <Legend wrapperStyle={{ fontSize: 10, color: '#64748b' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
