/**
 * Reports.jsx
 * Financial summary + PDF/Excel export of the full report payload.
 */

import { useEffect, useState } from 'react';
import { FileText, FileSpreadsheet } from 'lucide-react';
import Page from '../components/ui/Page';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import client, { unwrap } from '../api/client';
import { useToast } from '../components/ui/Toast';
import { money } from '../utils/format';
import { exportPDF, exportExcel } from '../utils/exporters';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  useEffect(() => {
    (async () => {
      try {
        setReport(await unwrap(client.get('/reports/summary')));
      } catch (err) {
        push(err.message, 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [push]);

  if (loading) return <div className="flex h-[50vh] items-center justify-center"><Spinner size={30} /></div>;
  if (!report) return null;

  const sym = report.currency_symbol;
  const s = report.summary;

  const tryExport = (fn, label) => {
    try { fn(report); push(`${label} exported`, 'success'); }
    catch (err) { push(`Export failed: ${err.message}`, 'error'); }
  };

  return (
    <Page>
      <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-slate-100">Reports</h1>
          <p className="text-xs text-status-neutral">Export your financial summary.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => tryExport(exportPDF, 'PDF')} className="btn-primary"><FileText size={16} /> PDF</button>
          <button onClick={() => tryExport(exportExcel, 'Excel')} className="btn-ghost"><FileSpreadsheet size={16} /> Excel</button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Summary label="Current Balance" value={money(s.current_balance, sym)} accent="text-sonar-cyan" />
        <Summary label="Accumulated Income" value={money(s.total_accumulated_income, sym)} accent="text-status-profit" />
        <Summary label="Total Expenses" value={money(s.total_expenses, sym)} accent="text-status-loss" />
        <Summary label="Net Profit" value={money(s.net_profit, sym)} accent={s.net_profit >= 0 ? 'text-status-profit' : 'text-status-loss'} />
      </div>

      <div className="glass-panel mb-6 overflow-x-auto p-4">
        <h2 className="mb-3 font-heading text-lg text-slate-100">Monthly Income</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-status-neutral">
              <th className="px-3 py-2">Month</th>
              <th className="px-3 py-2 text-right">Working Days</th>
              <th className="px-3 py-2 text-right">From Trips</th>
              <th className="px-3 py-2 text-right">Allowances</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2">Credited</th>
            </tr>
          </thead>
          <tbody>
            {report.monthly.map((m) => (
              <tr key={`${m.year}-${m.month}`} className="border-t border-ocean-border/50">
                <td className="px-3 py-2 text-slate-200">{m.month_name} {m.year}</td>
                <td className="tabular px-3 py-2 text-right text-slate-300">{m.total_working_days}</td>
                <td className="tabular px-3 py-2 text-right text-slate-300">{money(m.income_from_trips, sym)}</td>
                <td className="tabular px-3 py-2 text-right text-slate-300">{money(m.allowances, sym)}</td>
                <td className="tabular px-3 py-2 text-right text-status-profit">{money(m.total_income, sym)}</td>
                <td className="px-3 py-2"><Badge variant={m.is_credited ? 'completed' : 'pending'}>{m.is_credited ? 'Credited' : 'Pending'}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="glass-panel overflow-x-auto p-4">
        <h2 className="mb-3 font-heading text-lg text-slate-100">Trips</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-status-neutral">
              <th className="px-3 py-2">Trip</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Rate/day</th>
              <th className="px-3 py-2 text-right">Days</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {report.trips.map((t, i) => (
              <tr key={i} className="border-t border-ocean-border/50">
                <td className="px-3 py-2 text-slate-200">{t.title}</td>
                <td className="px-3 py-2"><Badge variant={t.status === 'Ongoing' ? 'ongoing' : 'completed'} /></td>
                <td className="tabular px-3 py-2 text-right text-slate-300">{money(t.daily_rate, sym)}</td>
                <td className="tabular px-3 py-2 text-right text-slate-300">{t.working_days}</td>
                <td className="tabular px-3 py-2 text-right text-status-profit">{money(t.total, sym)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}

function Summary({ label, value, accent }) {
  return (
    <div className="glass-panel p-4">
      <div className="label-text mb-1">{label}</div>
      <div className={`tabular font-heading text-xl font-semibold ${accent}`}>{value}</div>
    </div>
  );
}
