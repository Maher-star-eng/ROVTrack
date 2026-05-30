/**
 * MobileNav.jsx
 * Bottom tab bar shown below 1024px. Active tab glows.
 */

import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Ship, Receipt, FileBarChart, Settings } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/trips', label: 'Trips', icon: Ship },
  { to: '/transactions', label: 'Txns', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function MobileNav() {
  return (
    <nav
      className="glass-panel fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch justify-around rounded-none border-x-0 border-b-0 lg:hidden"
      style={{ borderTop: '1px solid rgba(0,229,255,0.10)' }}
    >
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-wide transition ${
              isActive ? 'text-sonar-cyan' : 'text-status-neutral'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                size={20}
                style={isActive ? { filter: 'drop-shadow(0 0 6px rgba(0,229,255,0.8))' } : undefined}
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
