import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Nav, Avatar, Rocket, UploadButton } from '../components/Bits';
import { DepositModal, WalletModal } from '../components/Deposit';
import { SwapModal, WithdrawModal } from '../components/Money';
import ChartModal from '../components/ChartModal';
import { api } from '../lib/api';
import { useApp } from '../App';
import { usePrices } from '../lib/prices';
import { ALL_MARKETS, coinMeta, f2, fPrice, fQty } from '../lib/assets';
import { totalUsd, traderPnl, tradePnl } from '../lib/calc';

function Spark({ up, seed }) {
  let d = ''; for (let j = 0; j < 16; j++) { const y = 12 - (up ? 1 : -1) * (j - 8) * 0.5 + Math.sin(j * 0.9 + seed * 1.7) * 4; d += (j ? ' L' : 'M') + ((j * 64) / 15).toFixed(1) + ' ' + Math.max(2, Math.min(22, y)).toFixed(1); }
  return <svg width="64" height="24" viewBox="0 0 64 24" aria-hidden="true" style={{ flex: 'none' }}><path d={d} fill="none" stroke={up ? 'var(--up)' : 'var(--down)'} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export default function Dashboard() {
  const { user, setUser, say } = useApp(); const { prices, live } = usePrices();
  const [bal, setBal] = useState({}); const [wds, setWds] = useState([]); const [swaps, setSwaps] = useState([]); const [profits, setProfits] = useState([]); const [swapFrom, setSwapFrom] = useState(''); const [chart, setChart] = useState(null); const [deps, setDeps] = useState([]); const [copies, setCopies] = useState([]); const [traders, setTraders] = useState([]);
  const [mkt, setMkt] = useState('All'); const [modal, setModal] = useState(''); const [rocket, setRocket] = useState(false);
  const prev = useRef(null);

  const load = useCallback(async () => {
    try {
      const [b, d, c, t, w, sw, pr] = await Promise.all([api.getBalances(user.id), api.getDeposits(user.id), api.getCopies(user.id), api.getTraders(),
        api.getWithdrawals(user.id).catch(() => []), api.getSwaps(user.id).catch(() => []), api.getProfits(user.id).catch(() => [])]);
      const sig = JSON.stringify(b);
      if (prev.current !== null) { const o = JSON.parse(prev.current); if (Object.keys(b).some((k) => (b[k] || 0) > (o[k] || 0) + 1e-12)) { setRocket(true); say(pr.some((x) => !x.seen) ? 'Profit has been added to your account.' : 'Your balance just went up.'); setTimeout(() => setRocket(false), 2800); } }
      prev.current = sig; setBal(b); setDeps(d); setCopies(c); setTraders(t); setWds(w); setSwaps(sw); setProfits(pr);
    } catch (e) {}
  }, [user.id, say]);
  useEffect(() => { load(); const i = setInterval(load, 4000); return () => clearInterval(i); }, [load]);
  const afterMove = async () => { prev.current = null; await load(); };
  const seenAll = async () => { try { await api.markProfitsSeen(); load(); } catch (e) { say(e.message); } };

  const total = totalUsd(bal, prices);
  const used = copies.reduce((a, c) => a + c.amount, 0);
  const holdings = Object.keys(bal).filter((k) => bal[k] > 0);
  const dayPnl = holdings.reduce((a, k) => { const p = prices[k] || { price: 1, chg: 0 }; const usd = bal[k] * p.price; return a + (usd - usd / (1 + p.chg / 100)); }, 0);
  const myCopies = copies.map((c) => {
    const t = traders.find((x) => x.id === c.trader_id); const pct = t ? traderPnl(t, prices) : 0;
    const sizeSum = t ? (t.trades || []).reduce((a, x) => a + Number(x.size || 0), 0) || 1 : 1;
    const lines = t ? (t.trades || []).map((x) => { const r = tradePnl(x, prices); const alloc = (c.amount * Number(x.size || 0)) / sizeSum; return { ...x, now: r.now, pct: r.pct, alloc, usd: (alloc * r.pct) / 100 }; }) : [];
    const added = profits.filter((x) => x.copy_id === c.id).reduce((a, x) => a + x.amount, 0);
    return { ...c, t, pct, pnl: (c.amount * pct) / 100, lines, added };
  }).filter((c) => c.t);
  const copyPnl = myCopies.reduce((a, c) => a + c.pnl + c.added, 0);
  const unseen = profits.filter((x) => !x.seen); const unseenSum = unseen.reduce((a, x) => a + x.amount, 0);
  const availUsd = Math.max(0, total - used);
  const nameOf = (id) => (traders.find((x) => x.id === id) || {}).name || 'a trader';
  const stamp = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const wallet = user.wallet ? user.wallet.split('|') : null;
  const list = ALL_MARKETS.filter((m) => mkt === 'All' || (mkt === 'Crypto' && m.kind === 'crypto') || (mkt === 'Forex' && m.kind === 'forex'));

  const setWallet = async (w) => { try { setUser(await api.updateProfile({ wallet: w })); say('Wallet connected'); } catch (e) { say(e.message); } };
  const setAvatar = async (a) => { try { setUser(await api.updateProfile({ avatar: a })); say('Photo saved'); } catch (e) { say(e.message); } };

  return (
    <div className="wrap">
      <Rocket on={rocket} />
      <Nav />
      <h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em', padding: '12px 0 20px' }}>Hey {user.username}.</h1>
      {!wallet && (
        <div className="between" style={{ background: 'var(--tint)', border: '1.5px solid var(--brand)', borderRadius: 20, padding: '22px 26px', marginBottom: 20 }}>
          <div style={{ flex: '1 1 280px' }}><h2 style={{ fontSize: 22 }}>Connect your wallet</h2><p className="ink2" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>Link your Phantom wallet to your account. To fund your account, use Deposit.</p></div>
          <button className="btn lg" onClick={() => setModal('wallet')}>Connect wallet</button>
        </div>)}

      {unseen.length > 0 && (
        <div className="between" style={{ background: 'var(--tint)', border: '1.5px solid var(--up)', borderRadius: 20, padding: '18px 24px', marginBottom: 20 }} role="status">
          <div style={{ flex: '1 1 260px' }}><h2 style={{ fontSize: 20, color: 'var(--up)' }}>Profit added: +${f2(unseenSum)}</h2><p className="ink2" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{unseen.length === 1 ? 'It was paid into your USDT balance for your copy of ' + nameOf(unseen[0].trader_id) + '.' : unseen.length + ' profit payments were paid into your USDT balance.'}{unseen[0].note ? ' "' + unseen[0].note + '"' : ''}</p></div>
          <button className="btn" onClick={seenAll}>Got it</button>
        </div>)}

      <div className="dark shine" style={{ borderRadius: 24, padding: 'clamp(20px,4vw,32px)', display: 'flex', flexWrap: 'wrap', gap: '20px 32px', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 20 }}>
        <div><div style={{ fontSize: 14, color: '#A9C4B6' }}>Total balance</div><div className="mono" style={{ fontSize: 'clamp(34px,8vw,54px)', color: '#5FE3A1', marginTop: 4 }}>${f2(total)}</div>
          <div className="row" style={{ gap: 8, marginTop: 6, fontSize: 15, flexWrap: 'wrap' }}><span className="mono" style={{ color: dayPnl >= 0 ? '#5FE3A1' : '#FF8A80' }}>{dayPnl >= 0 ? '+' : '−'}${f2(Math.abs(dayPnl))}</span><span style={{ color: '#A9C4B6' }}>today</span>{myCopies.length > 0 && <><span style={{ color: '#A9C4B6' }}>·</span><span className="mono" style={{ color: copyPnl >= 0 ? '#5FE3A1' : '#FF8A80' }}>{copyPnl >= 0 ? '+' : '−'}${f2(Math.abs(copyPnl))}</span><span style={{ color: '#A9C4B6' }}>on copied trades</span></>}</div>
          {used > 0 && <div style={{ fontSize: 13, color: '#A9C4B6', marginTop: 6 }}>${f2(used)} is being used for copying. Available: ${f2(Math.max(0, total - used))}</div>}</div>
        <div className="row" style={{ flexWrap: 'wrap' }}><button className="btn lg" style={{ background: '#5FE3A1', color: '#04140D' }} onClick={() => setModal('deposit')}>Deposit</button><button className="btn lg ghost" style={{ color: '#fff', borderColor: '#2B5A45' }} onClick={() => { setSwapFrom(''); setModal('swap'); }}>Swap</button><button className="btn lg ghost" style={{ color: '#fff', borderColor: '#2B5A45' }} onClick={() => setModal('withdraw')}>Withdraw</button><Link to="/traders" className="btn lg ghost" style={{ color: '#fff', borderColor: '#2B5A45' }}>Find a trader</Link></div>
      </div>

      <div className="card" style={{ padding: '6px 22px 18px', marginBottom: 20 }}>
        <div className="between" style={{ padding: '18px 0 12px' }}>
          <div className="row"><h2 style={{ fontSize: 22 }}>Markets</h2><span className="row muted" style={{ gap: 8, fontSize: 13 }}><i className="live-dot" />{live ? 'Live prices in USD' : 'Sample prices (live feed unavailable)'}</span></div>
          <div className="row" style={{ gap: 8 }}>{['All', 'Crypto', 'Forex'].map((n) => <button key={n} className={'pill' + (mkt === n ? ' on' : '')} onClick={() => setMkt(n)}>{n}</button>)}</div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', gap: '0 28px' }}>
          {list.map((m, i) => { const p = prices[m.sym] || { price: m.base, chg: 0 }; return (
            <div key={m.sym} className="row" role="button" tabIndex={0} aria-label={'Open ' + m.sym + ' chart'} onKeyDown={(e) => { if (e.key === 'Enter') setChart({ sym: m.sym }); }} onClick={() => setChart({ sym: m.sym })} style={{ padding: '12px 0', borderTop: '1px solid var(--line)', cursor: 'pointer' }}>
              <div className="avatar" style={{ width: 40, height: 40, background: m.color, fontSize: 11 }}>{m.sym.includes('/') ? m.sym.split('/')[0] : m.sym.slice(0, 4)}</div>
              <div style={{ flex: '1 1 0', minWidth: 0 }}><div style={{ fontWeight: 600 }}>{m.sym}</div><div className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</div></div>
              <Spark up={p.chg >= 0} seed={i} />
              <div style={{ textAlign: 'right', minWidth: 96 }}><div className="mono" style={{ fontSize: 15 }}>${fPrice(p.price)}</div><div className={'mono ' + (p.chg >= 0 ? 'up' : 'down')} style={{ fontSize: 13 }}>{p.chg >= 0 ? '+' : '−'}{Math.abs(p.chg).toFixed(2)}%</div></div>
            </div>); })}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start', marginBottom: 40 }}>
        <div style={{ flex: '2 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ padding: '6px 22px 10px' }}>
            <div style={{ padding: '18px 0 8px' }}><h2 style={{ fontSize: 22 }}>Your coins</h2></div>
            {!holdings.length && <div className="ink2" style={{ padding: '22px 0 18px', borderTop: '1px solid var(--line)', lineHeight: 1.5 }}>Nothing here yet. Hit Deposit, pick a coin and send it to your address. Once we confirm it, it shows up here.</div>}
            {holdings.map((k) => { const meta = coinMeta(k); const p = prices[k] || { price: 1, chg: 0 }; return (
              <div key={k} className="row" style={{ flexWrap: 'wrap', gap: '8px 16px', padding: '16px 0', borderTop: '1px solid var(--line)' }}>
                <div className="row" role="button" tabIndex={0} aria-label={'Open ' + k + ' chart'} onKeyDown={(e) => { if (e.key === 'Enter') setChart({ sym: k }); }} onClick={() => setChart({ sym: k })} style={{ flex: '1 1 150px', cursor: 'pointer' }}><div className="avatar" style={{ width: 42, height: 42, background: meta.color, fontSize: 13 }}>{k}</div><div><div style={{ fontWeight: 600 }}>{meta.name}</div><div className="mono muted" style={{ fontSize: 14 }}>{fQty(bal[k])} {k}</div></div></div>
                <div className="row" style={{ marginLeft: 'auto', gap: 14 }}><button className="btn line sm" onClick={() => { setSwapFrom(k); setModal('swap'); }}>Swap</button><div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 18 }}>${f2(bal[k] * p.price)}</div><div className={'mono ' + (p.chg >= 0 ? 'up' : 'down')} style={{ fontSize: 14 }}>{p.chg >= 0 ? '+' : '−'}{Math.abs(p.chg).toFixed(2)}%</div></div></div>
              </div>); })}
          </div>
          <div className="card" style={{ padding: '6px 22px 10px' }}>
            <div style={{ padding: '18px 0 8px' }}><h2 style={{ fontSize: 22 }}>Trades running now</h2></div>
            {!myCopies.length && <div className="ink2" style={{ padding: '22px 0 18px', borderTop: '1px solid var(--line)', lineHeight: 1.5 }}>No trades yet. Once you copy someone, their trades show up here and move with the market.</div>}
            {myCopies.map((c) => { const tot = c.pnl + c.added; return (
              <div key={c.id} style={{ padding: '16px 0', borderTop: '1px solid var(--line)' }}>
                <div className="between"><Link to={'/traders/' + c.t.id} className="row"><Avatar src={c.t.photo} name={c.t.name} size={40} /><div><div style={{ fontWeight: 600 }}>{c.t.name}</div><div className="muted" style={{ fontSize: 14 }}>Copying with ${f2(c.amount)} · stop at −{c.stop_pct}%</div></div></Link>
                  <div className="row"><div className={'mono ' + (tot >= 0 ? 'up' : 'down')} style={{ fontSize: 22, textAlign: 'right' }}>{tot >= 0 ? '+' : '−'}${f2(Math.abs(tot))}<div style={{ fontSize: 13 }}>profit so far</div></div><button className="btn ghost sm" onClick={async () => { await api.stopCopy(c.id); load(); say('Stopped copying ' + c.t.name); }}>Stop</button></div></div>
                <div style={{ marginTop: 12, background: 'var(--bg)', borderRadius: 14, padding: '4px 14px' }}>
                  {c.lines.map((x, i) => (
                    <div key={i} className="row" role="button" tabIndex={0} aria-label={'Open ' + x.pair + ' chart'} onKeyDown={(e) => { if (e.key === 'Enter') setChart({ sym: x.pair, entry: Number(x.entry), side: x.side }); }} onClick={() => setChart({ sym: x.pair, entry: Number(x.entry), side: x.side })} style={{ flexWrap: 'wrap', gap: '4px 16px', padding: '10px 0', borderTop: i ? '1px solid var(--line)' : 0, cursor: 'pointer' }}>
                      <div style={{ flex: '1 1 110px' }}><div style={{ fontWeight: 600 }}>{x.pair}</div><div className="muted" style={{ fontSize: 13 }}>{x.side} · ${f2(x.alloc)} in</div></div>
                      <div style={{ flex: '1 1 90px' }}><div className="muted" style={{ fontSize: 12 }}>Entry → Now</div><div className="mono" style={{ fontSize: 13 }}>{fPrice(x.entry)} → {fPrice(x.now)}</div></div>
                      <div className={'mono ' + (x.pct >= 0 ? 'up' : 'down')} style={{ flex: '0 0 96px', textAlign: 'right' }}>{x.usd >= 0 ? '+' : '−'}${f2(Math.abs(x.usd))}<div style={{ fontSize: 12 }}>{x.pct >= 0 ? '+' : '−'}{Math.abs(x.pct).toFixed(1)}%</div></div>
                    </div>))}
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: '4px 22px', marginTop: 10, fontSize: 14 }}>
                  <span className="muted">Market P/L <b className={'mono ' + (c.pnl >= 0 ? 'up' : 'down')}>{c.pnl >= 0 ? '+' : '−'}${f2(Math.abs(c.pnl))} ({c.pct >= 0 ? '+' : '−'}{Math.abs(c.pct).toFixed(1)}%)</b></span>
                  {c.added > 0 && <span className="muted">Profit added <b className="mono up">+${f2(c.added)}</b></span>}
                </div>
              </div>); })}
          </div>
          <div className="card" style={{ padding: '6px 22px 10px' }}>
            <div style={{ padding: '18px 0 8px' }}><h2 style={{ fontSize: 22 }}>Profit added</h2></div>
            {!profits.length && <div className="ink2" style={{ padding: '22px 0 18px', borderTop: '1px solid var(--line)', lineHeight: 1.5 }}>Nothing yet. When profit is added to a trade you copy, it shows here and goes straight into your USDT balance.</div>}
            {profits.slice(0, 10).map((x) => (
              <div key={x.id} className="between" style={{ padding: '14px 0', borderTop: '1px solid var(--line)', flexWrap: 'nowrap' }}>
                <div><div style={{ fontWeight: 600 }}>Profit added on your copy of {nameOf(x.trader_id)}</div><div className="muted" style={{ fontSize: 13 }}>{stamp(x.created_at)}{x.note ? ' · ' + x.note : ''}</div></div>
                <div className="mono up" style={{ fontSize: 18 }}>+${f2(x.amount)}</div>
              </div>))}
          </div>
        </div>
        <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card pad"><h2 style={{ fontSize: 20, marginBottom: 10 }}>Deposits</h2>
            {!deps.length && <div className="ink2" style={{ fontSize: 15 }}>None yet.</div>}
            {deps.slice(0, 8).map((d) => <div key={d.id} className="between" style={{ padding: '12px 0', borderTop: '1px solid var(--line)', flexWrap: 'nowrap' }}><div><div className="mono" style={{ fontSize: 15 }}>{fQty(d.qty)} {d.asset}</div><div className="muted" style={{ fontSize: 13 }}>{new Date(d.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div></div><span style={{ fontSize: 13, fontWeight: 600, padding: '6px 12px', borderRadius: 999, background: d.status === 'verified' ? 'var(--tint)' : 'var(--bg)', color: d.status === 'verified' ? 'var(--up)' : d.status === 'rejected' ? 'var(--down)' : 'var(--mute)' }}>{d.status === 'verified' ? 'Credited' : d.status === 'rejected' ? 'Rejected' : 'Waiting'}</span></div>)}
          </div>
          <div className="card pad"><h2 style={{ fontSize: 20, marginBottom: 10 }}>Withdrawals</h2>
            {!wds.length && <div className="ink2" style={{ fontSize: 15 }}>None yet.</div>}
            {wds.slice(0, 8).map((w) => <div key={w.id} className="between" style={{ padding: '12px 0', borderTop: '1px solid var(--line)', flexWrap: 'nowrap' }}><div><div className="mono" style={{ fontSize: 15 }}>{fQty(w.qty)} {w.asset}</div><div className="muted" style={{ fontSize: 13 }}>{stamp(w.created_at)}</div></div><span style={{ fontSize: 13, fontWeight: 600, padding: '6px 12px', borderRadius: 999, background: w.status === 'paid' ? 'var(--tint)' : 'var(--bg)', color: w.status === 'paid' ? 'var(--up)' : w.status === 'rejected' ? 'var(--down)' : 'var(--mute)' }}>{w.status === 'paid' ? 'Sent' : w.status === 'rejected' ? 'Refunded' : 'Waiting'}</span></div>)}
          </div>
          {swaps.length > 0 && <div className="card pad"><h2 style={{ fontSize: 20, marginBottom: 10 }}>Recent swaps</h2>
            {swaps.slice(0, 5).map((w) => <div key={w.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}><div className="mono" style={{ fontSize: 14 }}>{fQty(w.from_qty)} {w.from_coin} → {fQty(w.to_qty)} {w.to_coin}</div><div className="muted" style={{ fontSize: 13 }}>{stamp(w.created_at)}</div></div>)}
          </div>}
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}><h2 style={{ fontSize: 20 }}>Your profile photo</h2>
            <div className="row"><Avatar src={user.avatar} name={user.username} size={72} /><UploadButton onPick={setAvatar} /></div>
            <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>If you trade and want others to copy you, add a photo so people know who you are.</p></div>
          <div className="card pad"><div className="muted" style={{ fontSize: 14 }}>Wallet</div><div style={{ fontSize: 18, fontWeight: 600, marginTop: 6 }}>{wallet ? wallet[0] : 'Not connected'}</div><div className="mono muted" style={{ fontSize: 13, marginTop: 4, wordBreak: 'break-all' }}>{wallet ? wallet[1].slice(0, 6) + '…' + wallet[1].slice(-4) : ''}</div><button className="btn line sm" style={{ marginTop: 10 }} onClick={() => setModal('wallet')}>{wallet ? 'Switch wallet' : 'Connect wallet'}</button></div>
        </div>
      </div>
      <div className="muted" style={{ paddingBottom: 40, fontSize: 13 }}>Copy trading carries risk. You can lose money.</div>
      {modal === 'deposit' && <DepositModal onClose={() => setModal('')} onDone={load} say={say} />}
      {chart && <ChartModal sym={chart.sym} entry={chart.entry} side={chart.side} onClose={() => setChart(null)} />}
      {modal === 'swap' && <SwapModal bal={bal} availUsd={availUsd} from0={swapFrom} onClose={() => setModal('')} onDone={afterMove} say={say} />}
      {modal === 'withdraw' && <WithdrawModal bal={bal} availUsd={availUsd} onClose={() => setModal('')} onDone={afterMove} say={say} />}
      {modal === 'wallet' && <WalletModal onClose={() => setModal('')} onConnected={setWallet} say={say} />}
    </div>
  );
}
