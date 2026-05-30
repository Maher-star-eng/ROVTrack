/**
 * Setup.jsx
 * One-time first-launch setup: username, password, and initial balance.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/ui/Spinner';

export default function Setup() {
  const { setup } = useAuth();
  const [form, setForm] = useState({ username: '', password: '', confirm: '', initialBalance: '', currencySymbol: '$' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.username.trim().length < 3) return setError('Username must be at least 3 characters');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      await setup({
        username: form.username.trim(),
        password: form.password,
        initialBalance: Number(form.initialBalance || 0),
        currencySymbol: form.currencySymbol || '$',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel w-full max-w-md p-8"
      >
        <h1 className="mb-1 font-heading text-2xl font-semibold text-slate-100">Commission your control room</h1>
        <p className="mb-6 text-xs text-status-neutral">First launch — create your pilot account and starting balance.</p>

        <label className="label-text mb-1 block">Username</label>
        <input className="input-field mb-4" value={form.username} onChange={update('username')} autoFocus />

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label className="label-text mb-1 block">Password</label>
            <input type="password" className="input-field" value={form.password} onChange={update('password')} />
          </div>
          <div>
            <label className="label-text mb-1 block">Confirm</label>
            <input type="password" className="input-field" value={form.confirm} onChange={update('confirm')} />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <div>
            <label className="label-text mb-1 block">Symbol</label>
            <input className="input-field" value={form.currencySymbol} onChange={update('currencySymbol')} maxLength={3} />
          </div>
          <div className="col-span-2">
            <label className="label-text mb-1 block">Initial balance</label>
            <input type="number" step="0.01" className="input-field" value={form.initialBalance} onChange={update('initialBalance')} placeholder="5000.00" />
          </div>
        </div>

        {error && <p className="mb-4 text-xs text-status-loss">{error}</p>}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner size={16} /> : 'Initialize systems'}
        </button>
      </motion.form>
    </div>
  );
}
