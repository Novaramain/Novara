import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, connectBackend } from './lib/api';
import Splash from './components/Splash';
import Festive from './components/Festive';
import { FESTIVE_UNTIL } from './config';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Traders from './pages/Traders';
import TraderPage from './pages/TraderPage';
import Admin from './pages/Admin';
import Markets from './pages/Markets';
import Copying from './pages/Copying';
import History from './pages/History';
import Settings from './pages/Settings';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export default function App() {
  const [mode, setMode] = useState('');
  const [user, setUser] = useState(undefined); // undefined = loading
  const [pref, setPref] = useState(() => { try { return localStorage.getItem('novara-theme') || 'day'; } catch (e) { return 'day'; } });
  const [sysDark, setSysDark] = useState(() => { try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } });
  const theme = pref === 'auto' ? (sysDark ? 'night' : 'day') : pref;
  const [toast, setToast] = useState('');
  const inSeason = !!FESTIVE_UNTIL && Date.now() <= new Date(FESTIVE_UNTIL + 'T23:59:59').getTime();
  const [xmasOff, setXmasOff] = useState(() => { try { return localStorage.getItem('novara-festive') === 'off'; } catch (e) { return false; } });
  const festive = inSeason && !xmasOff;
  const setFestive = (on) => { setXmasOff(!on); try { localStorage.setItem('novara-festive', on ? 'on' : 'off'); } catch (e) {} };
  const loc = useLocation();

  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('novara-theme', pref); } catch (e) {} }, [theme, pref]);
  useEffect(() => { try { const m = window.matchMedia('(prefers-color-scheme: dark)'); const f = (e) => setSysDark(e.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); } catch (e) { return undefined; } }, []);
  useEffect(() => { (async () => { const m = await connectBackend(); setMode(m); try { setUser(await Promise.race([api.me(), new Promise((_, r) => setTimeout(r, 6000))])); } catch (e) { setUser(null); } })(); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const say = useCallback((m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), 3200); }, []);
  const value = useMemo(() => ({
    mode, user, setUser, theme, festive, inSeason, setFestive, themePref: pref, setThemePref: setPref, say, toggleTheme: () => setPref(theme === 'night' ? 'day' : 'night'),
    logout: async () => { await api.signOut(); setUser(null); },
  }), [mode, user, theme, pref, festive, inSeason, say]);

  if (user === undefined) return <Ctx.Provider value={value}><Splash /></Ctx.Provider>;
  const needUser = (el) => (user ? el : <Navigate to="/login" replace />);
  return (
    <Ctx.Provider value={value}>
      <Splash />
      {festive && <Festive />}
      {mode === 'demo' && <div className="banner">Demo mode: data is saved in this browser only. Run supabase/schema.sql in Supabase to switch on the real database.</div>}
      {toast && <div className="toast" role="status">{toast}</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Auth key="signup" start="signup" />} />
        <Route path="/login" element={<Auth key="login" start="login" />} />
        <Route path="/app" element={needUser(<Dashboard />)} />
        <Route path="/markets" element={needUser(<Markets />)} />
        <Route path="/copying" element={needUser(<Copying />)} />
        <Route path="/history" element={needUser(<History />)} />
        <Route path="/settings" element={needUser(<Settings />)} />
        <Route path="/traders" element={<Traders />} />
        <Route path="/traders/:id" element={<TraderPage />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Ctx.Provider>
  );
}
