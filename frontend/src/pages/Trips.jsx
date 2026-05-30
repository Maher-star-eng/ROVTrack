/**
 * Trips.jsx
 * Trip/contract management: list, create, edit, delete. Each mutation triggers
 * a backend monthly-income recalc.
 */

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Ship } from 'lucide-react';
import Page from '../components/ui/Page';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import client, { unwrap } from '../api/client';
import { useToast } from '../components/ui/Toast';
import { money, shortDate } from '../utils/format';

const EMPTY = { title: '', start_date: '', end_date: '', is_ongoing: false, daily_rate: '', allowance: '', notes: '' };

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [sym, setSym] = useState('$');
  const { push } = useToast();

  const load = useCallback(async () => {
    try {
      const [t, settings] = await Promise.all([
        unwrap(client.get('/trips')),
        unwrap(client.get('/settings')).catch(() => ({ currency_symbol: '$' })),
      ]);
      setTrips(t);
      setSym(settings.currency_symbol || '$');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title, start_date: t.start_date || '', end_date: t.end_date || '',
      is_ongoing: t.is_ongoing, daily_rate: t.daily_rate, allowance: t.allowance, notes: t.notes || '',
    });
    setOpen(true);
  };

  const update = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        daily_rate: Number(form.daily_rate),
        allowance: Number(form.allowance || 0),
        end_date: form.is_ongoing ? null : form.end_date,
      };
      if (editing) await unwrap(client.put(`/trips/${editing.id}`, payload));
      else await unwrap(client.post('/trips', payload));
      push(editing ? 'Trip updated' : 'Trip created', 'success');
      setOpen(false);
      await load();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete trip "${t.title}"? Monthly income will be recalculated.`)) return;
    try {
      await unwrap(client.delete(`/trips/${t.id}`));
      push('Trip deleted', 'success');
      await load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  return (
    <Page>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-slate-100">Trips & Contracts</h1>
          <p className="text-xs text-status-neutral">Daily-rate work logged across month boundaries.</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> New Trip</button>
      </div>

      {loading ? (
        <div className="flex h-[40vh] items-center justify-center"><Spinner size={28} /></div>
      ) : trips.length === 0 ? (
        <div className="glass-panel flex flex-col items-center gap-3 p-10 text-center">
          <Ship className="text-sonar-cyan/60" size={32} />
          <p className="text-sm text-status-neutral">No trips yet. Log your first contract.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {trips.map((t) => (
            <div key={t.id} className="glass-panel p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <h3 className="font-heading text-lg text-slate-100">{t.title}</h3>
                <Badge variant={t.is_ongoing ? 'ongoing' : 'completed'} />
              </div>
              <div className="mb-3 space-y-1 text-xs text-status-neutral">
                <div>{shortDate(t.start_date)} → {t.is_ongoing ? 'ongoing' : shortDate(t.end_date)}</div>
                <div className="tabular">{money(t.daily_rate, sym)}/day · {t.working_days} days · allowance {money(t.allowance, sym)}</div>
                {t.notes && <div className="italic text-slate-400">{t.notes}</div>}
              </div>
              <div className="flex items-center justify-between">
                <span className="tabular font-heading text-lg text-status-profit">{money(t.earned, sym)}</span>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(t)} className="btn-ghost px-2 py-1" aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => remove(t)} className="btn-danger px-2 py-1" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Trip' : 'New Trip'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label-text mb-1 block">Title</label>
            <input className="input-field" value={form.title} onChange={update('title')} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text mb-1 block">Start date</label>
              <input type="date" className="input-field" value={form.start_date} onChange={update('start_date')} required />
            </div>
            <div>
              <label className="label-text mb-1 block">End date</label>
              <input type="date" className="input-field" value={form.end_date || ''} onChange={update('end_date')} disabled={form.is_ongoing} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.is_ongoing} onChange={update('is_ongoing')} className="accent-sonar-cyan" />
            Ongoing (no end date — counts up to today)
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text mb-1 block">Daily rate ({sym})</label>
              <input type="number" step="0.01" min="0" className="input-field" value={form.daily_rate} onChange={update('daily_rate')} required />
            </div>
            <div>
              <label className="label-text mb-1 block">Allowance ({sym})</label>
              <input type="number" step="0.01" min="0" className="input-field" value={form.allowance} onChange={update('allowance')} />
            </div>
          </div>
          <div>
            <label className="label-text mb-1 block">Notes</label>
            <textarea className="input-field" rows={2} value={form.notes} onChange={update('notes')} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? <Spinner size={16} /> : 'Save Trip'}</button>
          </div>
        </form>
      </Modal>
    </Page>
  );
}
