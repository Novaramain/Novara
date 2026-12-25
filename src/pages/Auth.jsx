import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useApp } from '../App';
import { Logo, ThemeButton } from '../components/Bits';

const WORDS = ['tiger', 'mango', 'river', 'planet', 'copper', 'violet', 'anchor', 'lemon', 'orbit', 'pixel', 'falcon', 'maple', 'ember', 'cobalt', 'harbor', 'velvet'];
const pickWords = () => { const a = WORDS[Math.floor(Math.random() * WORDS.length)]; let b = WORDS[Math.floor(Math.random() * WORDS.length)]; if (a === b) b = 'comet'; return a + ' ' + b; };

export default function Auth({ start }) {
  const nav = useNavigate();
  const { setUser, say } = useApp();
  const [view, setView] = useState(start === 'login' ? 'login' : 'signup');
  const [f, setF] = useState({ email: '', username: '', password: '' });
  const [words, setWords] = useState(pickWords());
  const [typed, setTyped] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const toHuman = () => {
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Please enter a valid email.');
    if (!f.username.trim()) return setErr('Pick a username.');
    if (f.password.length < 8) return setErr('Password needs at least 8 characters.');
    setErr(''); setTyped(''); setWords(pickWords()); setView('human');
  };
  const verify = async () => {
    if (typed.trim().toLowerCase() !== words) return setErr('That does not match. Try again or get new words.');
    setBusy(true); setErr('');
    try { const u = await api.signUp(f); setUser(u); say('Welcome to Novara, ' + u.username); nav('/app'); } catch (e) { setErr(e.message); setView('signup'); }
    setBusy(false);
  };
  const login = async () => {
    if (!f.email || !f.password) return setErr('Enter your email and password.');
    setBusy(true); setErr('');
    try { const u = await api.signIn(f); setUser(u); nav(u.role === 'admin' ? '/admin' : '/app'); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const tab = (v) => ({ flex: 1, minHeight: 44, border: 0, borderRadius: 10, fontWeight: 600, fontSize: 15, background: view === v ? 'var(--brand)' : 'transparent', color: view === v ? 'var(--onbrand)' : 'var(--ink2)' });

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh' }}>
      <div className="dark" style={{ flex: '1 1 380px', padding: 'clamp(24px,5vw,48px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', minHeight: 320 }}>
        <div style={{ color: '#fff' }}><Logo /></div>
        <div aria-hidden="true" style={{ position: 'absolute', left: 24, right: 24, bottom: 210, height: 150, display: 'flex', alignItems: 'flex-end', gap: '4%' }}>
          {[70, 45, 85, 55, 95, 60, 80, 40, 75, 100, 58, 68].map((h, i) => <i key={i} className="candle" style={{ flex: 1, height: h + '%', background: '#5FE3A1', opacity: .5, borderRadius: '5px 5px 0 0', animationDelay: -i * 0.4 + 's', transformOrigin: 'bottom', minWidth: 6 }} />)}
        </div>
        <h2 style={{ position: 'relative', fontSize: 'clamp(28px,6vw,40px)', lineHeight: 1.08, letterSpacing: '-.02em', maxWidth: 380 }}>Two minutes from now you could be copying a trader.</h2>
      </div>
      <div style={{ flex: '1 1 440px', display: 'flex', flexDirection: 'column', padding: '20px clamp(16px,4vw,40px) 40px' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}><ThemeButton /></div>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
          <form onSubmit={(e) => e.preventDefault()} style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {(view === 'signup' || view === 'login') && (
              <div style={{ display: 'flex', gap: 6, background: 'var(--tint)', padding: 5, borderRadius: 14 }}>
                <button type="button" onClick={() => { setView('signup'); setErr(''); }} style={tab('signup')}>Sign up</button>
                <button type="button" onClick={() => { setView('login'); setErr(''); }} style={tab('login')}>Log in</button>
              </div>)}
            {view === 'signup' && (<>
              <h1 style={{ fontSize: 34, letterSpacing: '-.02em' }}>Make your account</h1>
              <div><label className="label" htmlFor="se">Email</label><input id="se" className="input" type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set('email')} /></div>
              <div><label className="label" htmlFor="su">Username</label><input id="su" className="input" type="text" autoComplete="username" placeholder="pick a name" value={f.username} onChange={set('username')} /></div>
              <div><label className="label" htmlFor="sp">Password</label><input id="sp" className="input" type="password" autoComplete="new-password" placeholder="at least 8 characters" value={f.password} onChange={set('password')} /></div>
              <div className="err" role="alert">{err}</div>
              <button type="submit" className="btn lg" onClick={toHuman}>Sign up</button>
              <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>No email code. Next step is a quick check that you're a person.</p>
            </>)}
            {view === 'human' && (<>
              <h1 style={{ fontSize: 34, letterSpacing: '-.02em' }}>One quick check</h1>
              <p className="ink2" style={{ margin: 0 }}>Type the words below exactly as you see them.</p>
              <div className="dark" role="img" aria-label={'Words to type: ' + words} style={{ borderRadius: 14, padding: 22, textAlign: 'center', overflow: 'hidden' }}><div className="mono" aria-hidden="true" style={{ fontSize: 30, letterSpacing: '.14em', color: '#5FE3A1', transform: 'skewX(-6deg) rotate(-1.5deg)', textDecoration: 'line-through', textDecorationColor: 'rgba(255,255,255,.25)', textDecorationThickness: 1 }}>{words}</div></div>
              <div><label className="label" htmlFor="hw">Words</label><input id="hw" className="input" autoComplete="off" autoCapitalize="none" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
              <div className="err" role="alert">{err}</div>
              <div className="row"><button type="button" className="btn ghost" onClick={() => { setWords(pickWords()); setTyped(''); setErr(''); }}>New words</button><button type="submit" className="btn lg" style={{ flex: 1 }} disabled={busy} onClick={verify}>{busy ? 'Creating…' : 'Confirm'}</button></div>
            </>)}
            {view === 'login' && (<>
              <h1 style={{ fontSize: 34, letterSpacing: '-.02em' }}>Welcome back</h1>
              <div><label className="label" htmlFor="le">Email</label><input id="le" className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></div>
              <div><label className="label" htmlFor="lp">Password</label><input id="lp" className="input" type="password" autoComplete="current-password" value={f.password} onChange={set('password')} /></div>
              <div className="err" role="alert">{err}</div>
              <button type="submit" className="btn lg" disabled={busy} onClick={login}>{busy ? 'Logging in…' : 'Log in'}</button>
            </>)}
            <Link to="/" className="muted" style={{ fontSize: 14, textAlign: 'center' }}>Back to home</Link>
          </form>
        </div>
      </div>
    </div>
  );
}
