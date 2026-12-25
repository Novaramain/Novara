import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, connectBackend } from './lib/api';
import Splash from './components/Splash';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Traders from './pages/Traders';
import TraderPage from './pages/TraderPage';
import Admin from './pages/Admin';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export default function App() {
  const [mode, setMode] = useState('');
  const [user, setUser] = useState(undefined); // undefined = loading
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('novara-theme') || 'day'; } catch (e) { return 'day'; } });
  const [toast, setToast] = useState('');
  const loc = useLocation();

  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('novara-theme', theme); } catch (e) {} }, [theme]);
  useEffect(() => { (async () => { const m = await connectBackend(); setMode(m); try { setUser(await Promise.race([api.me(), new Promise((_, r) => setTimeout(r, 6000))])); } catch (e) { setUser(null); } })(); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const say = useCallback((m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), 3200); }, []);
  const value = useMemo(() => ({
    mode, user, setUser, theme, say, toggleTheme: () => setTheme((t) => (t === 'night' ? 'day' : 'night')),
    logout: async () => { await api.signOut(); setUser(null); },
  }), [mode, user, theme, say]);

  if (user === undefined) return <Splash />;
  const needUser = (el) => (user ? el : <Navigate to="/login" replace />);
  return (
    <Ctx.Provider value={value}>
      <Splash />
      {mode === 'demo' && <div className="banner">Demo mode: data is saved in this browser only. Run supabase/schema.sql in Supabase to switch on the real database.</div>}
      {toast && <div className="toast" role="status">{toast}</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Auth key="signup" start="signup" />} />
        <Route path="/login" element={<Auth key="login" start="login" />} />
        <Route path="/app" element={needUser(<Dashboard />)} />
        <Route path="/traders" element={<Traders />} />
        <Route path="/traders/:id" element={<TraderPage />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Ctx.Provider>
  );
}
