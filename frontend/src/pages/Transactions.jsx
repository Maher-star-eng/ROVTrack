/**
 * Transactions.jsx
 * Transaction ledger: filterable list with create/edit/delete.
 */

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import Page from '../components/ui/Page';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import client, { unwrap } from '../api/client';
import { useToast } from '../components/ui/Toast';
import { money, shortDate, txnColor, txnSign } from '../utils/format';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'withdrawal', label: 'Withdrawal' },
  { value: 'income_credit', label: 'Income credit' },
  { value: 'adjustment', label: 'Adjustment' },
];

const today = () => new Date().toISOString().slice(0, 10);
const EMPTY = { type: 'expense', amount: '', category: 'Travel', description: '', date: today(), linked_trip_id: '' };

export default function Transactions() {
  const [txns, setTxns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: '', category: '', month: '', year: '' });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [sym, setSym] = useState('$');
  const { push } = useToast();

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v && params.append(k, v));
      const [list, cats, tripList, settings] = await Promise.all([
        unwrap(client.get(`/transactions?${params.toString()}`)),
        unwrap(client.get('/transactions/categories')).catch(() => []),
        unwrap(client.get('/trips')).catch(() => []),
        unwrap(client.get('/settings')).catch(() => ({ currency_symbol: '$' })),
      ]);
      setTxns(list);
      setCategories(cats);
      setTrips(tripList);
      setSym(settings.currency_symbol || '$');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, push]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm({ ...EMPTY, category: categories[0] || 'Travel' }); setOpen(true); };
  const openEdit = (t) => {
    setEditing(t);
    setForm({
      type: t.type, amount: t.amount, category: t.category, description: t.description || '',
      date: t.date, linked_trip_id: t.linked_trip_id || '',
    });
    setOpen(true);
  };

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        linked_trip_id: form.linked_trip_id ? Number(form.linked_trip_id) : null,
      };
      if (editing) await unwrap(client.put(`/transactions/${editing.id}`, payload));
      else await unwrap(client.post('/transactions', payload));
      push(editing ? 'Transaction updated' : 'Transaction added', 'success');
      setOpen(false);
      await load();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    if (!window.confirm('Delete this transaction? The balance will be recalculated.')) return;
    try {
      await unwrap(client.delete(`/transactions/${t.id}`));
      push('Transaction deleted', 'success');
      await load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const setFilter = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Page>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-slate-100">Transactions</h1>
          <p className="text-xs text-status-neutral">Expenses, withdrawals, salary credits, and adjustments.</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add</button>
      </div>

      <div className="glass-panel mb-4 grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
        <select className="input-field" value={filters.type} onChange={setFilter('type')}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select className="input-field" value={filters.category} onChange={setFilter('category')}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input-field" value={filters.month} onChange={setFilter('month')}>
          <option value="">All months</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>{new Date(2000, i, 1).toLocaleString('en-US', { month: 'long' })}</option>
          ))}
        </select>
        <input type="number" placeholder="Year" className="input-field" value={filters.year} onChange={setFilter('year')} />
      </div>

      {loading ? (
        <div className="flex h-[30vh] items-center justify-center"><Spinner size={28} /></div>
      ) : (
        <div className="glass-panel overflow-x-auto p-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-status-neutral">
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2 text-right">Amount</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {txns.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-status-neutral">No transactions match.</td></tr>
              )}
              {txns.map((t) => (
                <tr key={t.id} className="border-t border-ocean-border/50 hover:bg-ocean-surface/30">
                  <td className="px-3 py-2 text-status-neutral">{shortDate(t.date)}</td>
                  <td className="px-3 py-2"><Badge variant={t.type} /></td>
                  <td className="px-3 py-2 text-slate-200">{t.category}</td>
                  <td className="px-3 py-2 text-slate-400">{t.description || '—'}</td>
                  <td className={`tabular px-3 py-2 text-right ${txnColor(t.type)}`}>{txnSign(t.type)}{money(t.amount, sym)}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(t)} className="text-status-neutral hover:text-sonar-cyan" aria-label="Edit"><Pencil size={14} /></button>
                      <button onClick={() => remove(t)} className="text-status-neutral hover:text-status-loss" aria-label="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Transaction' : 'Add Transaction'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text mb-1 block">Type</label>
              <select className="input-field" value={form.type} onChange={update('type')}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text mb-1 block">Amount ({sym})</label>
              <input type="number" step="0.01" className="input-field" value={form.amount} onChange={update('amount')} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text mb-1 block">Category</label>
              <select className="input-field" value={form.category} onChange={update('category')}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text mb-1 block">Date</label>
              <input type="date" className="input-field" value={form.date} onChange={update('date')} required />
            </div>
          </div>
          <div>
            <label className="label-text mb-1 block">Linked trip (optional)</label>
            <select className="input-field" value={form.linked_trip_id} onChange={update('linked_trip_id')}>
              <option value="">None</option>
              {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text mb-1 block">Description</label>
            <input className="input-field" value={form.description} onChange={update('description')} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? <Spinner size={16} /> : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
