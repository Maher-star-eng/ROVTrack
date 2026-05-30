/**
 * Badge.jsx
 * Small colored pill for transaction types and trip statuses.
 */

const STYLES = {
  income_credit: 'bg-status-profit/15 text-status-profit border-status-profit/30',
  expense: 'bg-status-loss/15 text-status-loss border-status-loss/30',
  withdrawal: 'bg-status-loss/15 text-status-loss border-status-loss/30',
  adjustment: 'bg-sonar-cyan/15 text-sonar-cyan border-sonar-cyan/30',
  ongoing: 'bg-sonar-pulse/15 text-sonar-pulse border-sonar-pulse/30',
  completed: 'bg-status-neutral/15 text-status-neutral border-status-neutral/30',
  pending: 'bg-status-pending/15 text-status-pending border-status-pending/30',
};

const LABELS = {
  income_credit: 'Income',
  expense: 'Expense',
  withdrawal: 'Withdrawal',
  adjustment: 'Adjustment',
  ongoing: 'Ongoing',
  completed: 'Completed',
  pending: 'Pending',
};

export default function Badge({ variant = 'expense', children }) {
  const cls = STYLES[variant] || STYLES.expense;
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide ${cls}`}>
      {children || LABELS[variant] || variant}
    </span>
  );
}
