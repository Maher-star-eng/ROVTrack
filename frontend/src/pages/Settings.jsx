/**
 * Settings.jsx
 * Edit app settings (currency, symbol, initial balance, timezone) and sign out.
 * Changing the initial balance shifts the whole balance baseline.
 */

import { useEffect, useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import Page from '../components/ui/Page';
import Spinner from '../components/ui/Spinner';
import client, { unwrap } from '../api/client';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const { push } = useToast();
  const { logout, user } = useAuth();

  useEffect(() => {
    (async () => {
      try {
        setForm(await unwrap(client.get('/settings')));
      } catch (err) {
        push(err.message, 'error');
      }
    })();
  }, [push]);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await unwrap(client.put('/settings', {
        currency: form.currency,
        currency_symbol: form.currency_symbol,
        initial_balance: Number(form.initial_balance),
        timezone: form.timezone,
      }));
      setForm(updated);
      push('Settings saved', 'success');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="flex h-[40vh] items-center justify-center"><Spinner size={28} /></div>;

  return (
    <Page>
      <h1 className="mb-1 font-heading text-2xl font-semibold text-slate-100">Settings</h1>
      <p className="mb-6 text-xs text-status-neutral">Signed in as {user?.username || 'pilot'}.</p>

      <form onSubmit={save} className="glass-panel max-w-lg space-y-4 p-6">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label-text mb-1 block">Currency code</label>
            <input className="input-field" value={form.currency} onChange={update('currency')} maxLength={3} />
          </div>
          <div>
            <label className="label-text mb-1 block">Currency symbol</label>
            <input className="input-field" value={form.currency_symbol} onChange={update('currency_symbol')} maxLength={3} />
          </div>
        </div>
        <div>
          <label className="label-text mb-1 block">Initial balance</label>
          <input type="number" step="0.01" className="input-field" value={form.initial_balance} onChange={update('initial_balance')} />
          <p className="mt-1 text-[11px] text-status-neutral">Baseline from which all transactions are applied.</p>
        </div>
        <div>
          <label className="label-text mb-1 block">Timezone</label>
          <input className="input-field" value={form.timezone} onChange={update('timezone')} />
        </div>
        <div className="flex items-center justify-between pt-2">
          <button type="button" onClick={logout} className="btn-danger"><LogOut size={16} /> Sign out</button>
          <button type="submit" disabled={saving} className="btn-primary"><Save size={16} /> {saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Page>
  );
}
