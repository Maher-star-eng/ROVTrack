/**
 * Layout.jsx
 * Authenticated shell: sidebar (desktop) + bottom nav (mobile) over the
 * persistent ocean, with the routed page content offset for the sidebar.
 * Fetches settings + dashboard balance to feed the sidebar card.
 */

import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import SoundToggle from '../ui/SoundToggle';
import client, { unwrap } from '../../api/client';

export default function Layout() {
  const [balance, setBalance] = useState(0);
  const [symbol, setSymbol] = useState('$');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await unwrap(client.get('/dashboard'));
        if (active) {
          setBalance(data.kpis.current_balance);
          setSymbol(data.currency_symbol);
        }
      } catch {
        /* ignore — page-level loaders surface errors */
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="relative min-h-screen">
      <SoundToggle />
      <Sidebar balance={balance} symbol={symbol} />
      <main className="relative z-10 px-4 pb-24 pt-6 lg:ml-[220px] lg:px-6 lg:pb-8">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
