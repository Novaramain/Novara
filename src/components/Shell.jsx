import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo, Modal, Nav, ThemeButton } from './Bits';
import { useApp } from '../App';

const I = {
  dash: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', mk: 'M3 17l6-6 4 4 8-8M15 7h6v6', find: 'M16 11a4 4 0 100-8 4 4 0 000 8zM3 21v-1a6 6 0 0112 0v1M17 14a5 5 0 014 5v2',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', dep: 'M12 3v12m0 0l-4-4m4 4l4-4M4 20h16', swap: 'M7 7h13l-4-4M17 17H4l4 4', wd: 'M12 15V3m0 0L8 7m4-4l4 4M4 20h16',
  hist: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z', set: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4', out: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9', admin: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
};
const Ico = ({ d, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d={d} /></svg>;

const GROUPS = [
  { items: [['Dashboard', '/app', I.dash], ['Markets', '/markets', I.mk], ['Find traders', '/traders', I.find]] },
  { title: 'Me', items: [['Traders I copy', '/copying', I.star]] },
  { title: 'Money', items: [['Deposit', '/app?do=deposit', I.dep], ['Swap', '/app?do=swap', I.swap], ['Withdraw', '/app?do=withdraw', I.wd], ['History', '/history', I.hist], ['Settings', '/settings', I.set]] },
];

export function Shell({ children }) {
  const { user, theme, toggleTheme, logout } = useApp(); const loc = useLocation(); const [more, setMore] = useState(false);
  const here = (to) => !to.includes('?') && (loc.pathname === to || (to === '/traders' && loc.pathname.startsWith('/traders')));
  const tabs = [['Home', '/app', I.dash], ['Markets', '/markets', I.mk], ['Copying', '/copying', I.star]];
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main menu">
        <div style={{ padding: '0 8px 6px' }}><Logo size={22} /></div>
        {GROUPS.map((g, gi) => (
          <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {g.title && <div className="side-h">{g.title}</div>}
            {g.items.map(([label, to, d]) => <Link key={label} to={to} className={'side-a' + (here(to) ? ' on' : '')} aria-current={here(to) ? 'page' : undefined}><Ico d={d} />{label}</Link>)}
          </div>))}
        {user && user.role === 'admin' && <Link to="/admin" className="side-a"><Ico d={I.admin} />Admin</Link>}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 20 }}>
          <button className="side-b" onClick={toggleTheme}>{theme === 'night' ? 'Day mode' : 'Night mode'}</button>
          <button className="side-b out" onClick={logout}><Ico d={I.out} />Log out</button>
        </div>
      </aside>
      <div className="shell-main">
        <div className="topbar"><Logo size={22} /><ThemeButton /></div>
        <div className="shell-in">{children}</div>
      </div>
      <nav className="bottombar" aria-label="Main menu">
        {tabs.map(([label, to, d]) => <Link key={label} to={to} className={here(to) ? 'on' : ''}><Ico d={d} size={22} />{label}</Link>)}
        <button className={more ? 'on' : ''} onClick={() => setMore(true)}><Ico d={I.dep} size={22} />Money</button>
        <Link to="/settings" className={here('/settings') ? 'on' : ''}><Ico d={I.set} size={22} />Settings</Link>
      </nav>
      {more && (
        <Modal title="Money" onClose={() => setMore(false)} max={380}>
          {[['Deposit', '/app?do=deposit'], ['Swap', '/app?do=swap'], ['Withdraw', '/app?do=withdraw'], ['History', '/history'], ['Find traders', '/traders']].map(([l, to]) => <Link key={l} to={to} onClick={() => setMore(false)} className="btn ghost" style={{ justifyContent: 'center' }}>{l}</Link>)}
        </Modal>)}
    </div>
  );
}

// Signed-in people get the side menu; visitors get the plain top bar.
export function Page({ children, extra }) {
  const { user } = useApp();
  if (user) return <Shell>{children}</Shell>;
  return <div className="wrap"><Nav extra={extra} />{children}</div>;
}
