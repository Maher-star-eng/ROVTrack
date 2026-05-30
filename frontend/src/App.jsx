/**
 * App.jsx
 * Top-level routing + the persistent ocean scene. Gates pages by auth/setup
 * state and animates page transitions with Framer Motion.
 */

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import OceanScene from './three/OceanScene';
import LoadingScreen from './pages/LoadingScreen';
import Login from './pages/Login';
import Setup from './pages/Setup';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Trips from './pages/Trips';
import Transactions from './pages/Transactions';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
  const { loading, authenticated, needsSetup } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;

  return (
    <ToastProvider>
      {/* Persistent generative ocean behind all UI */}
      <OceanScene />

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public */}
          <Route
            path="/setup"
            element={needsSetup ? <Setup /> : <Navigate to={authenticated ? '/' : '/login'} replace />}
          />
          <Route
            path="/login"
            element={
              needsSetup ? <Navigate to="/setup" replace />
                : authenticated ? <Navigate to="/" replace />
                  : <Login />
            }
          />

          {/* Protected */}
          {needsSetup ? (
            <Route path="*" element={<Navigate to="/setup" replace />} />
          ) : !authenticated ? (
            <Route path="*" element={<Navigate to="/login" replace />} />
          ) : (
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/trips" element={<Trips />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          )}
        </Routes>
      </AnimatePresence>
    </ToastProvider>
  );
}
