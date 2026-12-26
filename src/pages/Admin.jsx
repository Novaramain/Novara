import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { DEFAULT_LIMITS, normLimits } from '../lib/limits';
import { DEFAULT_PERIOD } from '../lib/period';
import { Logo, ThemeButton, Avatar, Modal, UploadButton } from '../components/Bits';
import { api } from '../lib/api';
import { useApp } from '../App';
import { usePrices } from '../lib/prices';
import { DEFAULT_PAY, DEPOSIT_COINS, f2, fQty, coinMeta } from '../lib/assets';
import { totalUsd } from '../lib/calc';

const TABS = ['Users', 'Deposits', 'Withdrawals', 'Traders', 'Payments', 'Activity', 'Settings'];
const Switch = ({ on, set, label }) => <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}><i /><b /></button>;
const when = (s) => new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Admin() {
  const { user, logout, say } = useApp();
  const [tab, setTab] = useState('Users');
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return (
    <div className="wrap" style={{ padding: '80px 0', textAlign: 'center' }}><h1 style={{ fontSize: 32 }}>Admins only</h1><p className="ink2">This account is not an admin.</p><Link to="/app" className="btn" style={{ marginTop: 16 }}>Go to my dashboard</Link></div>);
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh' }}>
      <aside className="side">
        <div style={{ color: '#fff' }}><Logo /></div><div style={{ fontSize: 12, color: '#A9C4B6', letterSpacing: '.08em' }}>ADMIN</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, flexDirection: 'column' }} role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={'t' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
        <div style={{ marginTop: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}><Link to="/app" className="btn sm ghost" style={{ color: '#fff', borderColor: '#2B5A45' }}>Site</Link><button className="btn sm ghost" style={{ color: '#fff', borderColor: '#2B5A45' }} onClick={logout}>Log out</button><ThemeButton /></div>
      </aside>
      <main style={{ flex: '4 1 560px', minWidth: 0, padding: 'clamp(16px,3vw,32px)' }}>
        {tab === 'Users' && <Users say={say} />}
        {tab === 'Deposits' && <Deposits say={say} />}
        {tab === 'Withdrawals' && <Withdrawals say={say} />}
        {tab === 'Traders' && <Traders say={say} />}
        {tab === 'Payments' && <Payments say={say} />}
        {tab === 'Activity' && <Activity />}
        {tab === 'Settings' && <Settings say={say} />}
      </main>
    </div>
  );
}

function Users({ say }) {
  const { prices } = usePrices(); const [list, setList] = useState([]); const [sel, setSel] = useState(null);
  const load = useCallback(() => api.listUsers().then(setList).catch((e) => say(e.message)), [say]);
  useEffect(() => { load(); }, [load]);
  return (<>
    <h1 style={{ fontSize: 30, marginBottom: 16 }}>Users</h1>
    <div className="card tbl"><div>{list.map((u) => (
      <div key={u.id} className="row" style={{ padding: '14px 18px', borderTop: '1px solid var(--line)' }}>
        <Avatar src={u.avatar} name={u.username} size={40} />
        <div style={{ flex: '2 1 0', minWidth: 0 }}><div style={{ fontWeight: 600 }}>{u.username}{u.role === 'admin' ? ' (admin)' : ''}</div><div className="muted" style={{ fontSize: 13 }}>{u.email}</div></div>
        <div className="mono" style={{ flex: '1 1 0' }}>${f2(totalUsd(u.balances || {}, prices))}</div>
        <button className="btn sm line" onClick={() => setSel(u)}>View and edit</button>
      </div>))}{!list.length && <p className="muted" style={{ padding: 18 }}>No users yet.</p>}</div></div>
    {sel && <UserModal u={sel} say={say} onClose={() => { setSel(null); load(); }} />}
  </>);
}

function UserModal({ u, say, onClose }) {
  const { prices } = usePrices(); const [bal, setBal] = useState({}); const [deps, setDeps] = useState([]); const [copies, setCopies] = useState([]); const [traders, setTraders] = useState([]); const [profits, setProfits] = useState([]); const [pf, setPf] = useState({});
  const [asset, setAsset] = useState('USDT'); const [qty, setQty] = useState('');
  const load = useCallback(async () => { try { const [b, d, c, t, p] = await Promise.all([api.getBalances(u.id), api.getDeposits(u.id), api.getCopies(u.id), api.getTraders(), api.getProfits(u.id).catch(() => [])]); setBal(b); setDeps(d); setCopies(c); setTraders(t); setProfits(p); } catch (e) { say(e.message); } }, [u.id, say]);
  useEffect(() => { load(); }, [load]);
  const apply = async (sign) => { const n = Number(qty); if (!(n > 0)) return say('Enter an amount.'); try { await api.creditUser(u.id, asset, sign * n); setQty(''); say(sign > 0 ? 'Funds added' : 'Funds removed'); load(); } catch (e) { say(e.message); } };
  const addProfit = async (c) => { const f = pf[c.id] || {}; const n = Number(f.amt); if (!(n > 0)) return say('Enter the profit amount in dollars.'); try { await api.addProfit(c.id, n, f.note || ''); setPf({ ...pf, [c.id]: { amt: '', note: '' } }); say('Profit added. ' + u.username + ' will see it on their dashboard.'); load(); } catch (e) { say(e.message); } };
  return (
    <Modal title={'Viewing ' + u.username} onClose={onClose} max={560}>
      <div className="ink2" style={{ fontSize: 13, background: 'var(--tint)', borderRadius: 10, padding: '10px 12px' }}>This shows what {u.username} sees. You can change their balance below.</div>
      <div><div className="muted" style={{ fontSize: 13 }}>Total balance</div><div className="mono" style={{ fontSize: 30, color: 'var(--up)' }}>${f2(totalUsd(bal, prices))}</div></div>
      {Object.keys(bal).filter((k) => bal[k] > 0).map((k) => <div key={k} className="between" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}><span>{coinMeta(k).name}</span><span className="mono">{fQty(bal[k])} {k}</span></div>)}
      {copies.length > 0 && <div className="muted" style={{ fontSize: 13 }}>Copying {copies.length} trader(s), ${f2(copies.reduce((a, c) => a + c.amount, 0))} in total.</div>}
      <div className="label">Add or remove funds</div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <select className="input" style={{ width: 120 }} aria-label="Asset" value={asset} onChange={(e) => setAsset(e.target.value)}>{['USD', ...DEPOSIT_COINS].map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input" style={{ flex: 1, minWidth: 120 }} type="number" min="0" step="any" aria-label="Amount" placeholder="Amount" value={qty} onChange={(e) => setQty(e.target.value)} />
        <button className="btn" onClick={() => apply(1)}>Add</button><button className="btn ghost" onClick={() => apply(-1)}>Remove</button>
      </div>
      <div className="label">Add profit to their copied trades</div>
      {!copies.length && <div className="muted" style={{ fontSize: 14 }}>{u.username} is not copying anyone right now.</div>}
      {copies.map((c) => { const t = traders.find((x) => x.id === c.trader_id); const f = pf[c.id] || { amt: '', note: '' }; const added = profits.filter((x) => x.copy_id === c.id).reduce((a, x) => a + x.amount, 0); return (
        <div key={c.id} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="between"><b>{t ? t.name : c.trader_id}</b><span className="muted" style={{ fontSize: 13 }}>Copying with ${f2(c.amount)} · added so far +${f2(added)}</span></div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <input className="input" style={{ width: 120 }} type="number" min="0" step="any" aria-label="Profit amount in dollars" placeholder="Profit $" value={f.amt} onChange={(e) => setPf({ ...pf, [c.id]: { ...f, amt: e.target.value } })} />
            <input className="input" style={{ flex: 1, minWidth: 120 }} aria-label="Note for the user" placeholder="Note (optional)" value={f.note} onChange={(e) => setPf({ ...pf, [c.id]: { ...f, note: e.target.value } })} />
            <button className="btn sm" onClick={() => addProfit(c)}>Add profit</button>
          </div>
        </div>); })}
      <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>Profit is paid into the user's USDT balance and shows on their dashboard as "Profit added".</div>
      <div className="label">Their deposits</div>
      {deps.slice(0, 6).map((d) => <div key={d.id} className="between" style={{ fontSize: 14 }}><span className="mono">{fQty(d.qty)} {d.asset}</span><span className="muted">{d.status} · {when(d.created_at)}</span></div>)}
      {!deps.length && <div className="muted" style={{ fontSize: 14 }}>No deposits.</div>}
    </Modal>);
}

function Deposits({ say }) {
  const { prices } = usePrices(); const [list, setList] = useState([]); const [f, setF] = useState('pending');
  const load = useCallback(() => api.getDeposits(null).then(setList).catch((e) => say(e.message)), [say]);
  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, [load]);
  const act = async (fn, id, msg) => { try { await fn(id); say(msg); load(); } catch (e) { say(e.message); } };
  const shown = list.filter((d) => f === 'all' || d.status === f);
  return (<>
    <h1 style={{ fontSize: 30, marginBottom: 6 }}>Deposits</h1>
    <p className="ink2" style={{ marginTop: 0 }}>Check each payment arrived in your wallet, then verify it. The user is credited the same coin and amount.</p>
    <div className="row" style={{ gap: 8, margin: '12px 0' }}>{['pending', 'verified', 'rejected', 'all'].map((s) => <button key={s} className={'pill' + (f === s ? ' on' : '')} onClick={() => setF(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div>
    <div className="card tbl"><div>{shown.map((d) => (
      <div key={d.id} className="row" style={{ padding: '14px 18px', borderTop: '1px solid var(--line)', flexWrap: 'wrap', gap: '8px 16px' }}>
        <div style={{ flex: '1 1 140px' }}><div style={{ fontWeight: 600 }}>{d.username || 'user'}</div><div className="muted" style={{ fontSize: 13 }}>{when(d.created_at)} · {d.method}</div></div>
        <div style={{ flex: '1 1 140px' }}><div className="mono">{fQty(d.qty)} {d.asset}</div><div className="muted mono" style={{ fontSize: 13 }}>about ${f2(d.qty * ((prices[d.asset] && prices[d.asset].price) || 1))}</div></div>
        {d.status === 'pending' ? <div className="row"><button className="btn sm" onClick={() => act(api.verifyDeposit, d.id, 'Verified and credited')}>Verify</button><button className="btn sm ghost" onClick={() => act(api.rejectDeposit, d.id, 'Rejected')}>Reject</button></div> : <span className="muted" style={{ fontWeight: 600 }}>{d.status}</span>}
      </div>))}{!shown.length && <p className="muted" style={{ padding: 18 }}>Nothing here.</p>}</div></div>
  </>);
}

function Withdrawals({ say }) {
  const { prices } = usePrices(); const [list, setList] = useState([]); const [swaps, setSwaps] = useState([]); const [f, setF] = useState('pending');
  const load = useCallback(() => { api.getWithdrawals(null).then(setList).catch((e) => say(e.message)); api.getSwaps(null).then(setSwaps).catch(() => {}); }, [say]);
  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, [load]);
  const act = async (fn, id, msg) => { try { await fn(id); say(msg); load(); } catch (e) { say(e.message); } };
  const pr = (k) => (k === 'USD' ? 1 : (prices[k] && prices[k].price) || 0);
  const shown = list.filter((d) => f === 'all' || d.status === f);
  const off = (w) => { const a = w.from_qty * pr(w.from_coin), b = w.to_qty * pr(w.to_coin); if (!a || !b) return 0; const diff = Math.abs(b / a - 1); const mins = (Date.now() - new Date(w.created_at).getTime()) / 60000; return (mins < 30 && diff > 0.1) || diff > 0.5 ? diff : 0; };
  return (<>
    <h1 style={{ fontSize: 30, marginBottom: 6 }}>Withdrawals</h1>
    <p className="ink2" style={{ marginTop: 0 }}>Send the coins from your own wallet to the address shown, then press "Mark as sent". If you press "Reject", the amount goes back to the user's balance.</p>
    <div className="row" style={{ gap: 8, margin: '12px 0' }}>{['pending', 'paid', 'rejected', 'all'].map((s) => <button key={s} className={'pill' + (f === s ? ' on' : '')} onClick={() => setF(s)}>{s === 'paid' ? 'Sent' : s[0].toUpperCase() + s.slice(1)}</button>)}</div>
    <div className="card tbl"><div>{shown.map((d) => (
      <div key={d.id} className="row" style={{ padding: '14px 18px', borderTop: '1px solid var(--line)', flexWrap: 'wrap', gap: '8px 16px' }}>
        <div style={{ flex: '1 1 140px' }}><div style={{ fontWeight: 600 }}>{d.username || 'user'}</div><div className="muted" style={{ fontSize: 13 }}>{when(d.created_at)}</div></div>
        <div style={{ flex: '1 1 140px' }}><div className="mono">{fQty(d.qty)} {d.asset}</div><div className="muted mono" style={{ fontSize: 13 }}>about ${f2(d.qty * pr(d.asset))}</div></div>
        <div style={{ flex: '2 1 240px', minWidth: 0 }}><div className="muted" style={{ fontSize: 12 }}>Send to {d.network ? '(' + d.network + ')' : ''}</div><div className="mono" style={{ fontSize: 13, wordBreak: 'break-all' }}>{d.address}</div><button className="btn line sm" style={{ marginTop: 6 }} onClick={() => { try { navigator.clipboard.writeText(d.address); } catch (e) {} say('Address copied'); }}>Copy address</button></div>
        {d.status === 'pending' ? <div className="row"><button className="btn sm" onClick={() => act(api.approveWithdrawal, d.id, 'Marked as sent')}>Mark as sent</button><button className="btn sm ghost" onClick={() => act(api.rejectWithdrawal, d.id, 'Rejected and refunded')}>Reject</button></div> : <span className="muted" style={{ fontWeight: 600 }}>{d.status === 'paid' ? 'Sent' : 'Rejected'}</span>}
      </div>))}{!shown.length && <p className="muted" style={{ padding: 18 }}>Nothing here.</p>}</div></div>
    <h2 style={{ fontSize: 20, margin: '28px 0 6px' }}>Recent swaps</h2>
    <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Rates come from live prices on the user's screen. A red note means the swap rate looks far from today's market. Look at it before sending that user a withdrawal.</p>
    <div className="card tbl"><div>{swaps.slice(0, 30).map((w) => { const o = off(w); return (
      <div key={w.id} className="row" style={{ padding: '12px 18px', borderTop: '1px solid var(--line)', flexWrap: 'wrap', gap: '6px 16px' }}>
        <div style={{ flex: '1 1 140px' }}><b>{w.username || 'user'}</b><div className="muted" style={{ fontSize: 13 }}>{when(w.created_at)}</div></div>
        <div className="mono" style={{ flex: '2 1 240px', fontSize: 14 }}>{fQty(w.from_qty)} {w.from_coin} → {fQty(w.to_qty)} {w.to_coin}</div>
        {o > 0 && <div style={{ color: 'var(--down)', fontWeight: 600, fontSize: 13 }}>Rate is {(o * 100).toFixed(0)}% off today's market. Check this one.</div>}
      </div>); })}{!swaps.length && <p className="muted" style={{ padding: 18 }}>No swaps yet.</p>}</div></div>
  </>);
}

function Traders({ say }) {
  const [list, setList] = useState([]); const [ed, setEd] = useState(null); const [period, setPeriod] = useState(DEFAULT_PERIOD);
  useEffect(() => { api.getSetting('period', DEFAULT_PERIOD).then((v) => { if (typeof v === 'string' && v.trim()) setPeriod(v); }).catch(() => {}); }, []);
  const savePeriod = async () => { const v = period.trim(); if (!v) return say('Type the period, for example 24 hours.'); try { await api.setSetting('period', v); await api.addLog('Changed the results period to ' + v); say('Saved. Visitors now see "' + v + '".'); } catch (e) { say(e.message); } };
  const load = useCallback(() => api.getTraders().then(setList), []);
  useEffect(() => { load(); }, [load]);
  const blank = { id: 't' + Date.now().toString(36), name: '', handle: '@', market: 'Crypto', gain: 0, risk: 5, copiers: 0, photo: '', bio: '', trades: [] };
  const save = async () => { if (!ed.name.trim()) return say('Give the trader a name.'); try { await api.saveTrader({ ...ed, gain: Number(ed.gain), risk: Number(ed.risk), copiers: Number(ed.copiers), trades: ed.trades.map((t) => ({ ...t, entry: Number(t.entry), size: Number(t.size) })) }); await api.addLog('Saved trader ' + ed.name); say('Trader saved'); setEd(null); load(); } catch (e) { say(e.message); } };
  const up = (k) => (e) => setEd({ ...ed, [k]: e.target.value });
  const setTrade = (i, k, v) => setEd({ ...ed, trades: ed.trades.map((t, j) => (j === i ? { ...t, [k]: v } : t)) });
  return (<>
    <div className="between"><h1 style={{ fontSize: 30 }}>Traders</h1><button className="btn" onClick={() => setEd(blank)}>Add trader</button></div>
    <div className="card pad" style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
      <div style={{ flex: '1 1 220px' }}><label className="label" htmlFor="per">Period shown next to each trader's gain</label><input id="per" className="input" value={period} placeholder="For example 24 hours, 7 days, 30 days" onChange={(e) => setPeriod(e.target.value)} /></div>
      <button className="btn" onClick={savePeriod}>Save period</button>
      <p className="muted" style={{ flexBasis: '100%', margin: 0, fontSize: 13, lineHeight: 1.5 }}>This is only the label. Open each trader and set their gain (%) to match this period.</p>
    </div>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(260px,100%),1fr))', gap: 14, marginTop: 16 }}>{list.map((t) => (
      <div key={t.id} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><div className="row"><Avatar src={t.photo} name={t.name} size={48} /><div><b>{t.name}</b><div className="muted" style={{ fontSize: 13 }}>{t.market} · {t.gain}%</div></div></div><button className="btn sm line" onClick={() => setEd(JSON.parse(JSON.stringify(t)))}>Edit</button></div>))}</div>
    {ed && <Modal title={ed.name ? 'Edit ' + ed.name : 'New trader'} onClose={() => setEd(null)} max={620}>
      <div className="row"><Avatar src={ed.photo} name={ed.name} size={64} /><UploadButton onPick={(p) => setEd({ ...ed, photo: p })}>Upload trader photo</UploadButton></div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
        <div><label className="label">Name</label><input className="input" value={ed.name} onChange={up('name')} /></div>
        <div><label className="label">Handle</label><input className="input" value={ed.handle} onChange={up('handle')} /></div>
        <div><label className="label">Market</label><select className="input" value={ed.market} onChange={up('market')}>{['Crypto', 'Meme coins', 'Forex'].map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><label className="label">Gain over the period (%)</label><input className="input" type="number" step="any" value={ed.gain} onChange={up('gain')} /></div>
        <div><label className="label">Risk (1 to 10)</label><input className="input" type="number" min="1" max="10" value={ed.risk} onChange={up('risk')} /></div>
        <div><label className="label">Copiers</label><input className="input" type="number" min="0" value={ed.copiers} onChange={up('copiers')} /></div>
      </div>
      <div><label className="label">Short bio</label><input className="input" value={ed.bio} onChange={up('bio')} /></div>
      <div className="label">Open trades (pair must be a coin or pair listed in Markets, like BTC or EUR/USD)</div>
      {ed.trades.map((t, i) => (<div key={i} className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        <input className="input" style={{ width: 100 }} aria-label="Pair" value={t.pair} onChange={(e) => setTrade(i, 'pair', e.target.value.toUpperCase())} />
        <select className="input" style={{ width: 90 }} aria-label="Side" value={t.side} onChange={(e) => setTrade(i, 'side', e.target.value)}><option>Buy</option><option>Sell</option></select>
        <input className="input" style={{ width: 120 }} type="number" step="any" aria-label="Entry price" placeholder="Entry" value={t.entry} onChange={(e) => setTrade(i, 'entry', e.target.value)} />
        <input className="input" style={{ width: 80 }} type="number" aria-label="Size percent" placeholder="%" value={t.size} onChange={(e) => setTrade(i, 'size', e.target.value)} />
        <button className="btn ghost sm" onClick={() => setEd({ ...ed, trades: ed.trades.filter((_, j) => j !== i) })}>Remove</button></div>))}
      <button className="btn line sm" style={{ width: 'max-content' }} onClick={() => setEd({ ...ed, trades: [...ed.trades, { pair: 'BTC', side: 'Buy', entry: 0, size: 25 }] })}>Add trade</button>
      <button className="btn lg" onClick={save}>Save trader</button>
    </Modal>}
  </>);
}

function Payments({ say }) {
  const [pay, setPay] = useState(null); const [lim, setLim] = useState(normLimits());
  useEffect(() => { api.getSetting('limits', DEFAULT_LIMITS).then((x) => setLim(normLimits(x))).catch(() => {}); }, []);
  useEffect(() => { api.getSetting('pay', DEFAULT_PAY).then((p) => setPay({ coins: { ...DEFAULT_PAY.coins, ...(p.coins || {}) }, methods: { ...DEFAULT_PAY.methods, ...(p.methods || {}) } })); }, []);
  if (!pay) return <p className="muted">Loading…</p>;
  const setCoin = (c, k, v) => setPay({ ...pay, coins: { ...pay.coins, [c]: { ...pay.coins[c], [k]: v } } });
  const setMeth = (m, k, v) => setPay({ ...pay, methods: { ...pay.methods, [m]: { ...pay.methods[m], [k]: v } } });
  const save = async () => { try { await api.setSetting('pay', pay); await api.setSetting('limits', lim); await api.addLog('Updated payment settings and amount limits'); say('Payment settings saved'); } catch (e) { say(e.message); } };
  return (<>
    <div className="between"><h1 style={{ fontSize: 30 }}>Payments</h1><button className="btn" onClick={save}>Save changes</button></div>
    <p className="ink2">Paste your own wallet address for each coin. Customers will send funds there. Double check every character: a wrong address means lost money.</p>
    <h2 style={{ fontSize: 20, margin: '18px 0 6px' }}>Amount limits (USD)</h2>
    <p className="muted" style={{ fontSize: 13, margin: '0 0 10px' }}>People type their own amounts. Set the smallest and biggest allowed. Put 0 for no minimum and leave the maximum empty for no maximum.</p>
    <div className="card" style={{ padding: 16, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
      {[['dep_min', 'Deposit: minimum'], ['dep_max', 'Deposit: maximum'], ['copy_min', 'Copy trading: minimum'], ['copy_max', 'Copy trading: maximum']].map(([k, l]) => <div key={k}><label className="label" htmlFor={'lim-' + k}>{l}</label><input id={'lim-' + k} className="input mono" type="number" min="0" step="any" value={lim[k]} placeholder={k.endsWith('max') ? 'No maximum' : '0'} onChange={(e) => setLim({ ...lim, [k]: e.target.value })} /></div>)}
    </div>
    <h2 style={{ fontSize: 20, margin: '24px 0 10px' }}>Crypto wallets</h2>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{DEPOSIT_COINS.map((c) => (
      <div key={c} className="card" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: '0 0 70px', fontWeight: 700 }}>{c}</div>
        <div style={{ flex: '1 1 200px' }}><label className="label">Network</label><input className="input" value={pay.coins[c].net} onChange={(e) => setCoin(c, 'net', e.target.value)} /></div>
        <div style={{ flex: '2 1 260px' }}><label className="label">Wallet address</label><input className="input mono" value={pay.coins[c].addr} placeholder="paste address" onChange={(e) => setCoin(c, 'addr', e.target.value.trim())} /></div>
        <Switch on={pay.coins[c].on} set={(v) => setCoin(c, 'on', v)} label={'Turn ' + c + ' on or off'} />
      </div>))}</div>
    <h2 style={{ fontSize: 20, margin: '24px 0 10px' }}>Other ways to pay (off by default: customers only see the ones you switch on)</h2>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{Object.keys(pay.methods).map((m) => (
      <div key={m} className="card" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: '0 0 170px' }}><b>{pay.methods[m].name}</b><div className="muted" style={{ fontSize: 13 }}>{pay.methods[m].desc}</div></div>
        <div style={{ flex: '1 1 260px' }}><label className="label">Instructions shown to customers</label><textarea className="input" rows={2} style={{ height: 'auto', padding: 10 }} value={pay.methods[m].note} placeholder="Account details and how to pay" onChange={(e) => setMeth(m, 'note', e.target.value)} /></div>
        <Switch on={pay.methods[m].on} set={(v) => setMeth(m, 'on', v)} label={'Turn ' + pay.methods[m].name + ' on or off'} />
      </div>))}</div>
    <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, marginTop: 14 }}>Card, PayPal and Apple/Google Pay only work after you have a real payment provider account. Until then these just show your instructions text.</p>
  </>);
}

function Activity() {
  const [log, setLog] = useState([]);
  useEffect(() => { api.getLog().then(setLog).catch(() => {}); }, []);
  return (<><h1 style={{ fontSize: 30, marginBottom: 16 }}>Activity</h1><div className="card">{log.map((l, i) => <div key={i} className="between" style={{ padding: '12px 18px', borderTop: i ? '1px solid var(--line)' : 0 }}><span>{l.text}</span><span className="muted" style={{ fontSize: 13 }}>{when(l.created_at)}</span></div>)}{!log.length && <p className="muted" style={{ padding: 18 }}>Nothing yet.</p>}</div></>);
}

function Settings({ say }) {
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const go = async () => { if (a.length < 8) return say('Use at least 8 characters.'); if (a !== b) return say('The two passwords do not match.'); try { await api.changePassword(a); await api.addLog('Admin password changed'); setA(''); setB(''); say('Password changed'); } catch (e) { say(e.message); } };
  return (<><h1 style={{ fontSize: 30, marginBottom: 16 }}>Settings</h1>
    <div className="card pad" style={{ maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 14 }}><h2 style={{ fontSize: 20 }}>Change admin password</h2>
      <div><label className="label" htmlFor="np">New password</label><input id="np" className="input" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></div>
      <div><label className="label" htmlFor="np2">Type it again</label><input id="np2" className="input" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></div>
      <button className="btn" onClick={go}>Save password</button></div></>);
}
