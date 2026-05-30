/**
 * Login.jsx
 * Standard single-user login over the ocean scene.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/ui/Spinner';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel w-full max-w-sm p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="relative flex h-5 w-5 items-center justify-center">
            <span className="absolute inline-flex h-5 w-5 rounded-full bg-sonar-cyan/40 animate-sonar-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sonar-cyan" />
          </span>
          <h1 className="font-heading text-2xl font-semibold text-slate-100">ROVTrack</h1>
        </div>
        <p className="mb-6 text-xs text-status-neutral">Submarine control room access — pilot sign-in.</p>

        <label className="label-text mb-1 block">Username</label>
        <input className="input-field mb-4" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />

        <label className="label-text mb-1 block">Password</label>
        <input
          type="password"
          className="input-field mb-4"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="mb-4 text-xs text-status-loss">{error}</p>}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner size={16} /> : 'Dive in'}
        </button>
      </motion.form>
    </div>
  );
}
