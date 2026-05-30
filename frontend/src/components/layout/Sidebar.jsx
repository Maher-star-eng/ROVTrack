/**
 * Sidebar.jsx
 * Desktop navigation (>=1024px). Fixed glass panel with the logo + animated
 * sonar-ping, nav links, and a live balance card pinned at the bottom.
 */

import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Ship, Receipt, FileBarChart, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { money } from '../../utils/format';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/trips', label: 'Trips', icon: Ship },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ balance, symbol = '$' }) {
  const { logout, user } = useAuth();

  return (
    <aside className="glass-panel fixed left-0 top-0 z-40 hidden h-screen w-[220px] flex-col rounded-none rounded-r-2xl p-4 lg:flex">
      {/* Logo */}
      <div className="mb-8 flex items-center gap-3 px-1">
        <span className="relative flex h-5 w-5 items-center justify-center">
          <span className="absolute inline-flex h-5 w-5 rounded-full bg-sonar-cyan/40 animate-sonar-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sonar-cyan" />
        </span>
        <span className="font-heading text-xl font-semibold tracking-wide text-slate-100">ROVTrack</span>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-sm transition ${
                isActive
                  ? 'border-sonar-cyan bg-sonar-cyan/10 text-sonar-cyan'
                  : 'border-transparent text-slate-300 hover:bg-ocean-surface/50 hover:text-slate-100'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Balance card */}
      <div className="mt-4 rounded-xl border border-ocean-border bg-ocean-mid/60 p-3">
        <div className="label-text mb-1">Current Balance</div>
        <div className="tabular font-heading text-lg font-semibold text-sonar-cyan">
          {money(balance, symbol)}
        </div>
      </div>

      <button onClick={logout} className="mt-3 flex items-center gap-2 px-3 py-2 text-xs text-status-neutral hover:text-status-loss">
        <LogOut size={14} /> Sign out{user ? ` (${user.username})` : ''}
      </button>
    </aside>
  );
}
