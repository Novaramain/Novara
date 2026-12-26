import React, { useState } from 'react';
import { Page } from '../components/Shell';
import { Avatar, UploadButton } from '../components/Bits';
import { WalletModal } from '../components/Deposit';
import { api } from '../lib/api';
import { useApp } from '../App';
import { loadAddrs, loadPrefs, saveAddrs, savePrefs } from '../lib/prefs';

const Switch = ({ on, set, label }) => <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}><i /><b /></button>;
const TABS = ['Profile', 'Security', 'Preferences', 'Wallet'];

export default function Settings() {
  const { user, setUser, say, themePref, setThemePref, logout, festive, inSeason, setFestive } = useApp();
  const [tab, setTab] = useState('Profile');
  const [name, setName] = useState(user.username); const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [pf, setPf] = useState(() => loadPrefs(user.id)); const [addrs, setAddrs] = useState(() => loadAddrs(user.id));
  const [na, setNa] = useState({ label: '', coin: 'USDT', addr: '' }); const [adding, setAdding] = useState(false); const [wm, setWm] = useState(false);
  const wallet = user.wallet ? user.wallet.split('|') : null;
  const since = user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '';

  const saveProfile = async () => {
    const n = name.trim(); if (n.length < 3) return say('Your username needs at least 3 characters.');
    if (n === user.username) return say('Nothing to save.');
    setBusy(true); try { setUser(await api.updateProfile({ username: n })); say('Profile saved'); } catch (e) { say(/duplicate|unique/i.test(e.message) ? 'That username is taken.' : e.message); } setBusy(false);
  };
  const setAvatar = async (a) => { try { setUser(await api.updateProfile({ avatar: a })); say(a ? 'Photo saved' : 'Photo removed'); } catch (e) { say(e.message); } };
  const changePw = async () => {
    if (!cur) return say('Type your current password.');
    if (pw.length < 8) return say('Use at least 8 characters for the new password.');
    if (pw !== pw2) return say('The two new passwords do not match.');
    setBusy(true);
    try { try { await api.signIn({ email: user.email, password: cur }); } catch (e) { throw new Error('Your current password is wrong.'); } await api.changePassword(pw); setCur(''); setPw(''); setPw2(''); say('Password updated'); } catch (e) { say(e.message); }
    setBusy(false);
  };
  const setP = (k, v) => { const n = { ...pf, [k]: v }; setPf(n); savePrefs(user.id, n); };
  const addAddr = () => {
    if (na.addr.trim().length < 10) return say('Paste the full wallet address.');
    const n = [...addrs, { ...na, label: na.label.trim() || na.coin + ' wallet', addr: na.addr.trim() }]; setAddrs(n); saveAddrs(user.id, n); setNa({ label: '', coin: 'USDT', addr: '' }); setAdding(false); say('Address saved');
  };
  const delAddr = (i) => { const n = addrs.filter((_, j) => j !== i); setAddrs(n); saveAddrs(user.id, n); };
  const connect = async (w) => { try { setUser(await api.updateProfile({ wallet: w })); say('Wallet connected'); } catch (e) { say(e.message); } };
  const disconnect = async () => { try { setUser(await api.updateProfile({ wallet: '' })); say('Wallet disconnected'); } catch (e) { say(e.message); } };

  const Card = ({ title, sub, children }) => <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}><div><h2 style={{ fontSize: 22 }}>{title}</h2>{sub && <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{sub}</p>}</div>{children}</div>;
  return (
    <Page>
      <h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em', padding: '28px 0 16px' }}>Settings</h1>
      <div className="row" role="tablist" style={{ flexWrap: 'wrap', gap: 8, paddingBottom: 20 }}>{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={'pill' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>

      {tab === 'Profile' && <Card title="Profile">
        <div className="row" style={{ flexWrap: 'wrap', gap: 18 }}><Avatar src={user.avatar} name={user.username} size={84} />
          <div><div style={{ fontWeight: 700, fontSize: 20 }}>{user.username}</div>{since && <div className="muted" style={{ fontSize: 14 }}>Member since {since}</div>}
            <div className="row" style={{ marginTop: 10, gap: 8 }}><UploadButton onPick={setAvatar}>Upload a photo</UploadButton>{user.avatar && <button className="btn ghost sm" onClick={() => setAvatar('')}>Remove</button>}</div></div></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', gap: 16 }}>
          <div><label className="label" htmlFor="st-name">Username</label><input id="st-name" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label" htmlFor="st-mail">Email</label><input id="st-mail" className="input" value={user.email} readOnly style={{ opacity: .75 }} /></div>
        </div>
        <div><button className="btn" onClick={saveProfile} disabled={busy}>Save changes</button></div>
      </Card>}

      {tab === 'Security' && <Card title="Security" sub="Change your password. Use something only you know.">
        <div style={{ maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label" htmlFor="st-cur">Current password</label><input id="st-cur" className="input" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></div>
          <div><label className="label" htmlFor="st-new">New password</label><input id="st-new" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div><label className="label" htmlFor="st-new2">Type the new password again</label><input id="st-new2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          <div><button className="btn line" onClick={changePw} disabled={busy}>Update password</button></div>
        </div>
      </Card>}

      {tab === 'Preferences' && <>
        <Card title="Look" sub="How Novara looks on this device.">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{[['day', 'Day'], ['night', 'Night'], ['auto', 'Match my device']].map(([v, l]) => <button key={v} className={'pill' + (themePref === v ? ' on' : '')} onClick={() => setThemePref(v)}>{l}</button>)}</div>
        </Card>
        {inSeason && <Card title="Christmas" sub="Snow, Santa hats and Santa's sleigh. Switches itself off after the holidays."><div className="between" style={{ flexWrap: 'nowrap' }}><span>Show Christmas decorations</span><Switch on={festive} set={setFestive} label="Show Christmas decorations" /></div></Card>}
        <Card title="Tell me when" sub="These messages pop up while Novara is open on this device.">
          {[['big', 'A trade I copy gains or loses a lot'], ['profit', 'Profit is added to my account'], ['money', 'A deposit or withdrawal is updated']].map(([k, l], i) => (
            <div key={k} className="between" style={{ flexWrap: 'nowrap', borderTop: i ? '1px solid var(--line)' : 0, paddingTop: i ? 8 : 0 }}><span>{l}</span><Switch on={pf[k]} set={(v) => setP(k, v)} label={l} /></div>))}
        </Card></>}

      {tab === 'Wallet' && <>
        <Card title="Wallet" sub="Your connected wallet. We only see the public address.">
          <div className="row" style={{ background: 'var(--bg)', borderRadius: 14, padding: '14px 16px', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ flex: '1 1 200px', minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 17 }}>{wallet ? wallet[0] : 'No wallet connected'}</div><div className="mono muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{wallet ? wallet[1].slice(0, 6) + '…' + wallet[1].slice(-4) : 'Connect Phantom to link it to your account.'}</div></div>
            <div className="row" style={{ gap: 8 }}><button className="btn line sm" onClick={() => setWm(true)}>{wallet ? 'Switch wallet' : 'Connect Phantom'}</button>{wallet && <button className="btn ghost sm" onClick={disconnect}>Disconnect</button>}</div>
          </div>
        </Card>
        <Card title="Saved withdrawal addresses" sub="Saved on this device only. Pick one when you withdraw.">
          {!addrs.length && !adding && <div className="muted" style={{ fontSize: 14 }}>None saved yet.</div>}
          {addrs.map((a, i) => <div key={i} className="between" style={{ flexWrap: 'nowrap', borderTop: i ? '1px solid var(--line)' : 0, paddingTop: i ? 10 : 0 }}><div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{a.label} <span className="muted" style={{ fontWeight: 500, fontSize: 13 }}>· {a.coin}</span></div><div className="mono muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{a.addr}</div></div><button className="btn ghost sm" onClick={() => delAddr(i)}>Remove</button></div>)}
          {adding ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 520 }}>
              <div className="row"><input className="input" placeholder="Name, for example My Phantom" aria-label="Name" value={na.label} onChange={(e) => setNa({ ...na, label: e.target.value })} /><select className="input" style={{ width: 110 }} aria-label="Coin" value={na.coin} onChange={(e) => setNa({ ...na, coin: e.target.value })}>{['USDT', 'USDC', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'].map((c) => <option key={c}>{c}</option>)}</select></div>
              <input className="input mono" placeholder="Paste the wallet address" aria-label="Wallet address" value={na.addr} onChange={(e) => setNa({ ...na, addr: e.target.value })} />
              <div className="row"><button className="btn sm" onClick={addAddr}>Save address</button><button className="btn ghost sm" onClick={() => setAdding(false)}>Cancel</button></div>
            </div>) : <div><button className="btn line sm" onClick={() => setAdding(true)}>+ Add address</button></div>}
        </Card></>}

      <div style={{ paddingBottom: 40 }}><button className="btn ghost" onClick={logout}>Log out</button></div>
      {wm && <WalletModal onClose={() => setWm(false)} onConnected={connect} say={say} />}
    </Page>
  );
}
