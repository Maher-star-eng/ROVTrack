/**
 * Dashboard.jsx
 * Landing page: salary alert banner, KPI cards, charts, recent transactions,
 * and active trips — all over the persistent ocean scene.
 */

import { useCallback, useEffect, useState } from 'react';
import { Wallet, TrendingUp, BadgeDollarSign, Receipt, PiggyBank, Ship, Zap } from 'lucide-react';
import Page from '../components/ui/Page';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import IncomeExpenseBar from '../components/charts/IncomeExpenseBar';
import BalanceLine from '../components/charts/BalanceLine';
import ExpenseDonut from '../components/charts/ExpenseDonut';
import client, { unwrap } from '../api/client';
import { useToast } from '../components/ui/Toast';
import { money, shortDate, txnColor, txnSign } from '../utils/format';
import { useRovStore } from '../store/rovStore';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [crediting, setCrediting] = useState(false);
  const { push } = useToast();
  const rovNear = useRovStore((s) => s.rovState === 'APPROACH');

  const load = useCallback(async () => {
    try {
      setData(await unwrap(client.get('/dashboard')));
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => { load(); }, [load]);

  const creditSalary = async () => {
    if (!data?.salaryAlert) return;
    setCrediting(true);
    try {
      const { year, month } = data.salaryAlert;
      await unwrap(client.post(`/monthly/${year}/${month}/credit`));
      push('Salary credited to balance', 'success');
      await load();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setCrediting(false);
    }
  };

  if (loading) {
    return <div className="flex h-[60vh] items-center justify-center"><Spinner size={32} /></div>;
  }
  if (!data) return null;

  const { kpis, charts, recentTransactions, activeTrips, salaryAlert, currency_symbol: sym } = data;
  const glow = rovNear ? 'rov-near' : '';

  return (
    <Page>
      <h1 className="mb-1 font-heading text-2xl font-semibold text-slate-100">Mission Dashboard</h1>
      <p className="mb-6 text-xs text-status-neutral">Live financial telemetry from the deep.</p>

      {salaryAlert && (
        <div className={`glass-panel ${glow} mb-6 flex flex-col items-start justify-between gap-3 border-status-pending/30 p-4 sm:flex-row sm:items-center`}>
          <div className="flex items-center gap-3">
            <Zap className="text-status-pending" size={20} />
            <span className="text-sm text-slate-200">
              Your <strong className="text-status-pending">{salaryAlert.month_name}</strong> salary is ready to credit —{' '}
              <span className="tabular font-heading text-status-pending">{money(salaryAlert.amount, sym)}</span>.
            </span>
          </div>
          <button onClick={creditSalary} disabled={crediting} className="btn-primary">
            {crediting ? <Spinner size={16} /> : 'Credit Now'}
          </button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Current Balance" value={kpis.current_balance} prefix={sym} accent="text-sonar-cyan" icon={Wallet} />
        <KpiCard label="This Month Earnings" value={kpis.this_month_earnings} prefix={sym} accent="text-status-profit" icon={TrendingUp} />
        <KpiCard label="Previous Month Paid" value={kpis.previous_month_paid} prefix={sym} accent="text-status-profit" icon={BadgeDollarSign} />
        <KpiCard label="Total Expenses" value={kpis.total_expenses} prefix={sym} accent="text-status-loss" icon={Receipt} />
        <KpiCard label="Net Profit" value={kpis.net_profit} prefix={sym} accent={kpis.net_profit >= 0 ? 'text-status-profit' : 'text-status-loss'} icon={PiggyBank} />
        <KpiCard label="Active Trips" value={kpis.active_trips} decimals={0} accent="text-sonar-cyan" icon={Ship} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={`glass-panel ${glow} p-4`}>
          <h2 className="mb-3 font-heading text-lg text-slate-100">Income vs Expenses</h2>
          <IncomeExpenseBar data={charts.incomeExpense} symbol={sym} />
        </div>
        <div className={`glass-panel ${glow} p-4`}>
          <h2 className="mb-3 font-heading text-lg text-slate-100">Balance Trend — 90 days</h2>
          <BalanceLine data={charts.balanceTrend} symbol={sym} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={`glass-panel ${glow} p-4`}>
          <h2 className="mb-3 font-heading text-lg text-slate-100">Recent Transactions</h2>
          <div className="divide-y divide-ocean-border/60">
            {recentTransactions.length === 0 && <p className="py-4 text-sm text-status-neutral">No transactions yet.</p>}
            {recentTransactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={t.type} />
                    <span className="truncate text-sm text-slate-200">{t.category}</span>
                  </div>
                  <div className="text-[11px] text-status-neutral">{shortDate(t.date)}{t.description ? ` · ${t.description}` : ''}</div>
                </div>
                <span className={`tabular text-sm ${txnColor(t.type)}`}>{txnSign(t.type)}{money(t.amount, sym)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className={`glass-panel ${glow} p-4`}>
            <h2 className="mb-3 font-heading text-lg text-slate-100">Active Trips</h2>
            {activeTrips.length === 0 && <p className="text-sm text-status-neutral">No ongoing trips.</p>}
            {activeTrips.map((t) => (
              <div key={t.id} className="mb-2 flex items-center justify-between rounded-lg border border-ocean-border bg-ocean-mid/40 p-3">
                <div>
                  <div className="text-sm text-slate-200">{t.title}</div>
                  <div className="text-[11px] text-status-neutral">{t.days_elapsed} days · {money(t.daily_rate, sym)}/day</div>
                </div>
                <span className="tabular text-sm text-status-profit">{money(t.earned, sym)}</span>
              </div>
            ))}
          </div>
          <div className={`glass-panel ${glow} p-4`}>
            <h2 className="mb-3 font-heading text-lg text-slate-100">Expense Breakdown — this month</h2>
            <ExpenseDonut data={charts.expenseBreakdown} symbol={sym} />
          </div>
        </div>
      </div>
    </Page>
  );
}
