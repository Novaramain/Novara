import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/Bits';
import { Page } from '../components/Shell';
import CoinIcon from '../components/Coin';
import ChartModal from '../components/ChartModal';
import { api } from '../lib/api';
import { useApp } from '../App';
import { usePrices } from '../lib/prices';
import { tradePnl, totalUsd } from '../lib/calc';
import { f2, fPrice } from '../lib/assets';
import { usePeriod } from '../lib/period';
import { useLimits, checkRange, rangeText } from '../lib/limits';

export default function TraderPage() {
  const { id } = useParams(); const nav = useNavigate(); const period = usePeriod();
  const { user, say } = useApp(); const { prices } = usePrices();
  const [t, setT] = useState(null); const [bal, setBal] = useState({}); const [copies, setCopies] = useState([]);
  const [chart, setChart] = useState(null); const lim = useLimits(); const [amtIn, setAmtIn] = useState(''); const amt = Number(amtIn) || 0; const [stop, setStop] = useState(20); const [busy, setBusy] = useState(false);
  useEffect(() => { api.getTraders().then((l) => setT(l.find((x) => x.id === id) || false)); }, [id]);
  useEffect(() => { if (user) { api.getBalances(user.id).then(setBal).catch(() => {}); api.getCopies(user.id).then(setCopies).catch(() => {}); } }, [user]);
  if (t === null) return <Page><p className="muted">Loading…</p></Page>;
  if (t === false) return <Page><p>Trader not found. <Link to="/traders" style={{ color: 'var(--brand)' }}>Back to traders</Link></p></Page>;
  const total = totalUsd(bal, prices); const used = copies.reduce((a, c) => a + c.amount, 0); const avail = Math.max(0, total - used);
  const mine = copies.find((c) => c.trader_id === t.id);
  const start = async () => {
    if (!user) return nav('/signup');
    const bad = checkRange(amt, lim.copy_min, lim.copy_max, 'amount to copy with'); if (bad) return say(bad);
    if (avail < amt) return say('Not enough available balance. Deposit first.');
    setBusy(true);
    try { await api.createCopy({ trader_id: t.id, amount: amt, stop_pct: stop }); say('You are now copying ' + t.name); nav('/app'); } catch (e) { say(e.message); }
    setBusy(false);
  };
  return (
    <Page extra={<Link to="/traders" className="muted hide-sm" style={{ fontWeight: 600, fontSize: 15 }}>All traders</Link>}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, padding: '16px 0 64px', alignItems: 'flex-start' }}>
        <div style={{ flex: '2 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
            <Avatar src={t.photo} name={t.name} size={96} />
            <div><h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em' }}>{t.name}</h1><div className="muted">{t.handle} · {t.market}</div><p className="ink2" style={{ margin: '6px 0 0', maxWidth: 520 }}>{t.bio}</p></div>
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(130px,100%),1fr))', gap: 12 }}>
            {[[period, (Number(t.gain) >= 0 ? '+' : '−') + Math.abs(Number(t.gain)).toFixed(1) + '%', Number(t.gain) >= 0 ? 'up' : 'down'], ['Risk score', t.risk + ' / 10', ''], ['Copiers', Number(t.copiers).toLocaleString('en-US'), '']].map(([a, b, c]) => <div key={a} className="card" style={{ padding: 16, borderRadius: 14 }}><div className="muted" style={{ fontSize: 13 }}>{a}</div><div className={c} style={{ fontFamily: "'Bricolage Grotesque'", fontSize: 28, fontWeight: 700 }}>{b}</div></div>)}
          </div>
          <div className="card" style={{ padding: '8px 24px 12px' }}>
            <div className="between" style={{ padding: '18px 0 10px' }}><h2 style={{ fontSize: 24 }}>Open trades right now</h2><span className="muted" style={{ fontSize: 13 }}>Tap a trade to see its chart</span></div>
            {(t.trades || []).map((x, i) => { const p = tradePnl(x, prices); return (
              <div key={i} className="row" role="button" tabIndex={0} aria-label={'Open ' + x.pair + ' chart'} onKeyDown={(e) => { if (e.key === 'Enter') setChart(x); }} onClick={() => setChart(x)} style={{ flexWrap: 'wrap', gap: '8px 20px', padding: '16px 0', borderTop: '1px solid var(--line)', cursor: 'pointer' }}>
                <div className="row" style={{ flex: '1 1 160px' }}><CoinIcon sym={x.pair} size={36} /><div><div style={{ fontWeight: 600, fontSize: 17 }}>{x.pair}</div><div className="muted" style={{ fontSize: 14 }}>{x.side} · {x.size}% of portfolio</div></div></div>
                <div style={{ flex: '1 1 100px' }}><div className="muted" style={{ fontSize: 13 }}>Entry</div><div className="mono">{fPrice(x.entry)}</div></div>
                <div style={{ flex: '1 1 100px' }}><div className="muted" style={{ fontSize: 13 }}>Now</div><div className="mono">{fPrice(p.now)}</div></div>
                <div className={'mono ' + (p.pct >= 0 ? 'up' : 'down')} style={{ flex: '0 0 90px', textAlign: 'right', fontSize: 22 }}>{p.pct >= 0 ? '+' : '−'}{Math.abs(p.pct).toFixed(1)}%</div>
              </div>); })}
            {(!t.trades || !t.trades.length) && <p className="muted" style={{ padding: '10px 0 16px' }}>No open trades right now.</p>}
          </div>
        </div>
        <div className="card pad" style={{ flex: '1 1 320px', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h2 style={{ fontSize: 26 }}>Copy {t.name}</h2>
          {mine ? <p className="ink2">You are already copying {t.name} with ${f2(mine.amount)}. <Link to="/app" style={{ color: 'var(--brand)', fontWeight: 600 }}>See it on your dashboard</Link>.</p> : (<>
            <div><label className="label" htmlFor="cp-amt">Amount to copy with (USD)</label><input id="cp-amt" className="input mono" type="number" min="0" step="any" inputMode="decimal" placeholder="Type your amount" value={amtIn} onChange={(e) => setAmtIn(e.target.value)} />{rangeText(lim.copy_min, lim.copy_max) && <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{rangeText(lim.copy_min, lim.copy_max)}</div>}</div>
            <div><div className="label">Stop copying if I lose</div><div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{[10, 20, 30].map((v) => <button key={v} className={'pill brand' + (stop === v ? ' on' : '')} onClick={() => setStop(v)}>{v}%</button>)}</div></div>
            <div className="ink2" style={{ background: 'var(--bg)', borderRadius: 12, padding: '14px 16px', fontSize: 14, lineHeight: 1.5 }}>{amt > 0 ? <>You copy with <b style={{ color: 'var(--ink)' }}>${f2(amt)}</b>. </> : 'Type the amount you want to copy with. '}{user ? <>Available to copy: <b style={{ color: 'var(--ink)' }}>${f2(avail)}</b>.</> : 'Sign up to start.'}</div>
            {user && avail < amt ? <Link to="/app" className="btn lg">Deposit to copy</Link> : <button className="btn lg" onClick={start} disabled={busy}>{user ? (busy ? 'Starting…' : 'Start copying') : 'Sign up to copy'}</button>}
          </>)}
          <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>You can lose some or all of the money you copy with. Past results do not predict future ones.</div>
        </div>
      </div>
      {chart && <ChartModal sym={chart.pair} entry={Number(chart.entry)} side={chart.side} onClose={() => setChart(null)} />}
    </Page>
  );
}
