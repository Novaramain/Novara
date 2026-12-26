import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../App';
import { Hat } from './Festive';

export function Logo({ size = 26 }) {
  const { festive } = useApp();
  return (
    <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: "'Bricolage Grotesque',sans-serif", fontWeight: 700, fontSize: size, letterSpacing: '-.02em' }}>
      <span style={{ width: size + 4, height: size + 4, borderRadius: 9, background: 'var(--brand)', display: 'grid', placeItems: 'center', position: 'relative' }}>
        <svg width={size * .7} height={size * .7} viewBox="0 0 18 18" aria-hidden="true"><path d="M3 14V4l12 10V4" fill="none" stroke="var(--onbrand)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {festive && <Hat className="xm-logo-hat" size={Math.round(size * 1.05)} />}
      </span>Novara
    </Link>
  );
}

export function ThemeButton() {
  const { theme, toggleTheme } = useApp();
  return (
    <button onClick={toggleTheme} aria-label="Switch between day and night" className="pill" style={{ minWidth: 44, padding: '0 14px', borderRadius: 12 }}>
      {theme === 'night' ? 'Day' : 'Night'}
    </button>
  );
}

export function Avatar({ src, name = '?', size = 44 }) {
  return src
    ? <img className="avatar" src={src} alt={name} style={{ width: size, height: size }} />
    : <div className="avatar" style={{ width: size, height: size, fontSize: size * .38 }}>{(name || '?').slice(0, 1).toUpperCase()}</div>;
}

export function Nav({ extra }) {
  const { user, logout } = useApp();
  return (
    <div className="between" style={{ padding: '20px 0' }}>
      <Logo />
      <nav className="row" style={{ gap: 24, fontWeight: 500, fontSize: 15, color: 'var(--ink2)' }}>
        <Link to="/traders">Traders</Link>
        {user && <Link to="/app">Dashboard</Link>}
        {user && user.role === 'admin' && <Link to="/admin">Admin</Link>}
      </nav>
      <div className="row" style={{ gap: 10 }}>
        <ThemeButton />
        {extra}
        {user ? <button className="btn ghost sm" onClick={logout}>Log out</button> : (<>
          <Link to="/login" className="btn ghost sm hide-sm">Log in</Link>
          <Link to="/signup" className="btn sm">Sign up</Link>
        </>)}
      </div>
    </div>
  );
}

export function Rocket({ on }) {
  if (!on) return null;
  const sparks = [[46, 70, -160, -300, .3], [52, 72, 150, -340, .5], [40, 68, -240, -120, .7], [58, 70, 230, -160, .9], [50, 64, 20, -380, .6]];
  return (
    <div aria-hidden="true">
      <svg className="rocket" width="60" height="140" viewBox="0 0 60 140"><path className="flame" d="M22 84 Q30 140 38 84Z" fill="#FFB347" /><path className="flame" d="M26 84 Q30 120 34 84Z" fill="#FFF1B8" /><path d="M30 2 C46 22 48 52 44 84 H16 C12 52 14 22 30 2Z" fill="#E8F3EC" /><circle cx="30" cy="42" r="8" fill="#0A5C3B" /><circle cx="30" cy="42" r="4" fill="#5FE3A1" /><path d="M16 66 L4 90 L18 84Z M44 66 L56 90 L42 84Z" fill="#5FE3A1" /></svg>
      {sparks.map((s, i) => <i key={i} className="spark" style={{ left: s[0] + '%', top: s[1] + '%', '--dx': s[2] + 'px', '--dy': s[3] + 'px', animationDelay: s[4] + 's' }} />)}
    </div>
  );
}

export function Modal({ title, onClose, children, max = 480 }) {
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-label={title} style={{ maxWidth: max }}>
        <div className="between"><h2 style={{ fontSize: 24 }}>{title}</h2><button onClick={onClose} aria-label="Close" className="pill" style={{ width: 44, padding: 0, borderRadius: 10, fontSize: 20 }}>×</button></div>
        {children}
      </div>
    </div>
  );
}

// resize any picked image to a small square JPEG (data URL) so it is cheap to store
export function pickPhoto(file, size = 160) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => {
      const im = new Image();
      im.onerror = reject;
      im.onload = () => {
        const cv = document.createElement('canvas'); cv.width = cv.height = size;
        const m = Math.min(im.width, im.height);
        cv.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, size, size);
        resolve(cv.toDataURL('image/jpeg', 0.8));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

export function UploadButton({ onPick, children = 'Upload photo' }) {
  return (
    <label className="btn line sm" style={{ position: 'relative', cursor: 'pointer' }}>
      {children}
      <input type="file" accept="image/*" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
        onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) onPick(await pickPhoto(f)); e.target.value = ''; }} />
    </label>
  );
}
