import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Page } from '../components/Shell';
import { Avatar, Modal } from '../components/Bits';
import CoinIcon from '../components/Coin';
import ChartModal from '../components/ChartModal';
import { api } from '../lib/api';
import { useApp } from '../App';
import { usePrices } from '../lib/prices';
import { buildCopies, totalUsd } from '../lib/calc';
import { f2 } from '../lib/assets';
import { usePeriod } from '../lib/period';
import { useLimits, checkRange, rangeText } from '../lib/limits';

const sgn = (v) => (v >= 0 ? '+' : '−') + '$' + f2(Math.abs(v));
const day = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

function EditCopy({ c, avail, onClose, onSaved, say }) {
  const [amt, setAmt] = useState(String(c.amount)); const [stop, setStop] = useState(c.stop_pct || 20); const [busy, setBusy] = useState(false);
  const room = avail + c.amount; const lim = useLimits();
  const save = async () => {
    const n = Number(amt);
    const bad = checkRange(n, lim.copy_min, lim.copy_max, 'amount to copy with'); if (bad) return say(bad);
    if (n > room + 1e-9) return say('You can copy with at most $' + f2(room) + '. Deposit more first.');
    setBusy(true);
    try { await api.updateCopy(c.id, { amount: n, stop_pct: stop }); say('Saved'); onSaved(); onClose(); } catch (e) { say(e.message); }
    setBusy(false);
  };
  return (
    <Modal title={'Your copy of ' + c.t.name} onClose={onClose} max={440}>
      <div><label className="label" htmlFor="ce-amt">Amount to copy with (USD)</label>
        <input id="ce-amt" className="input mono" type="number" min="10" step="any" value={amt} onChange={(e) => setAmt(e.target.value)} />
        <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>You can use up to ${f2(room)} on this copy.{rangeText(lim.copy_min, lim.copy_max) ? ' ' + rangeText(lim.copy_min, lim.copy_max) + '.' : ''}</div></div>
      <div><div className="label">Stop copying if I lose</div><div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{[10, 20, 30].map((v) => <button key={v} className={'pill brand' + (stop === v ? ' on' : '')} onClick={() => setStop(v)}>{v}%</button>)}</div></div>
      <button className="btn lg" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </Modal>);
}

export default function Copying() {
  const { user, say } = useApp(); const { prices } = usePrices(); const period = usePeriod();
  const [data, setData] = useState(null); const [chart, setChart] = useState(null); const [edit, setEdit] = useState(null);
  const load = useCallback(async () => {
    try { const [b, c, t, p] = await Promise.all([api.getBalances(user.id), api.getCopies(user.id), api.getTraders(), api.getProfits(user.id).catch(() => [])]); setData({ b, c, t, p }); } catch (e) { setData({ b: {}, c: [], t: [], p: [] }); }
  }, [user.id]);
  useEffect(() => { load(); const i = setInterval(load, 6000); return () => clearInterval(i); }, [load]);
  const list = data ? buildCopies(data.c, data.t, data.p, prices) : [];
  const used = list.reduce((a, c) => a + c.amount, 0); const profit = list.reduce((a, c) => a + c.pnl + c.added, 0);
  const avail = data ? Math.max(0, totalUsd(data.b, prices) - used) : 0;
  const stop = async (c) => { if (!window.confirm('Stop copying ' + c.t.name + '? The money goes back to your available balance.')) return; try { await api.stopCopy(c.id); say('Stopped copying ' + c.t.name); load(); } catch (e) { say(e.message); } };
  return (
    <Page>
      <h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em', padding: '28px 0 20px' }}>Traders I copy</h1>
      <div className="dark" style={{ borderRadius: 20, padding: '20px 26px', display: 'flex', flexWrap: 'wrap', gap: '16px 40px', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div className="row" style={{ gap: 40, flexWrap: 'wrap' }}>
          <div><div style={{ fontSize: 13, color: '#A9C4B6' }}>Traders you copy</div><div className="mono" style={{ fontSize: 28 }}>{list.length}</div></div>
          <div><div style={{ fontSize: 13, color: '#A9C4B6' }}>Money in copied trades</div><div className="mono" style={{ fontSize: 28 }}>${f2(used)}</div></div>
          <div><div style={{ fontSize: 13, color: '#A9C4B6' }}>Profit so far</div><div className="mono" style={{ fontSize: 28, color: profit >= 0 ? '#5FE3A1' : '#FF8A80' }}>{sgn(profit)}</div></div>
        </div>
        <Link to="/traders" className="btn" style={{ background: '#5FE3A1', color: '#04140D' }}>Find a trader</Link>
      </div>
      {data && !list.length && <div className="card pad ink2" style={{ lineHeight: 1.6, marginBottom: 40 }}>You are not copying anyone yet. Open <Link to="/traders" style={{ color: 'var(--brand)', fontWeight: 600 }}>Find traders</Link>, pick someone, and copy them with an amount you choose.</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 40 }}>
        {list.map((c) => { const t = c.t; const tot = c.pnl + c.added; return (
          <div key={c.id} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="between" style={{ alignItems: 'flex-start' }}>
              <div className="row" style={{ alignItems: 'flex-start', flex: '1 1 280px', minWidth: 0 }}>
                <Avatar src={t.photo} name={t.name} size={64} />
                <div style={{ minWidth: 0 }}><div style={{ fontFamily: "'Bricolage Grotesque'", fontWeight: 700, fontSize: 22 }}>{t.name}</div><div className="muted" style={{ fontSize: 14 }}>{t.handle} · {t.market}</div><div className="ink2" style={{ fontSize: 14, marginTop: 4, lineHeight: 1.4 }}>{t.bio}</div></div>
              </div>
              <div className="row" style={{ gap: 22 }}>
                {[[period, (Number(t.gain) >= 0 ? '+' : '−') + Math.abs(Number(t.gain)).toFixed(1) + '%', Number(t.gain) >= 0 ? 'up' : 'down'], ['Risk', t.risk + '/10', ''], ['Copiers', Number(t.copiers).toLocaleString('en-US'), '']].map(([a, b, k]) => <div key={a} style={{ textAlign: 'right' }}><div className="muted" style={{ fontSize: 12 }}>{a}</div><div className={'mono ' + k} style={{ fontSize: 17 }}>{b}</div></div>)}
              </div>
            </div>
            <div style={{ background: 'var(--bg)', borderRadius: 14, padding: '14px 18px' }}>
              <div style={{ fontWeight: 600, marginBottom: 10 }}>Your copy</div>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 14 }}>
                <div><div className="muted" style={{ fontSize: 12 }}>Amount</div><div className="mono" style={{ fontSize: 17 }}>${f2(c.amount)}</div></div>
                <div><div className="muted" style={{ fontSize: 12 }}>Stop loss</div><div className="mono" style={{ fontSize: 17 }}>−{c.stop_pct}%</div></div>
                <div><div className="muted" style={{ fontSize: 12 }}>Started</div><div style={{ fontSize: 17 }}>{day(c.created_at)}</div></div>
                <div><div className="muted" style={{ fontSize: 12 }}>Profit so far</div><div className={'mono ' + (tot >= 0 ? 'up' : 'down')} style={{ fontSize: 17 }}>{sgn(tot)}</div></div>
              </div>
              <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>Market <span className={'mono ' + (c.pnl >= 0 ? 'up' : 'down')}>{sgn(c.pnl)}</span> · Profit added by Novara <span className="mono up">{sgn(c.added)}</span></div>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="muted" style={{ fontSize: 13, marginRight: 4 }}>Trading now</span>
              {c.lines.map((x, i) => <button key={i} aria-label={'Open ' + x.pair + ' chart'} onClick={() => setChart(x)} className="row" style={{ gap: 6, padding: '5px 12px 5px 6px', borderRadius: 999, background: 'var(--bg)', border: 0, color: 'inherit', fontSize: 14, fontWeight: 600 }}><CoinIcon sym={x.pair} size={22} />{x.pair} · {x.side}</button>)}
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
              <Link to={'/traders/' + t.id} className="btn sm">View full profile</Link>
              <button className="btn line sm" onClick={() => setEdit(c)}>Edit amount and stop loss</button>
              <button className="btn ghost sm" style={{ color: 'var(--down)', borderColor: 'var(--down)' }} onClick={() => stop(c)}>Stop copying</button>
            </div>
          </div>); })}
      </div>
      <div className="muted" style={{ paddingBottom: 40, fontSize: 13 }}>Copy trading carries risk. You can lose money.</div>
      {chart && <ChartModal sym={chart.pair} entry={Number(chart.entry)} side={chart.side} onClose={() => setChart(null)} />}
      {edit && <EditCopy c={edit} avail={avail} onClose={() => setEdit(null)} onSaved={load} say={say} />}
    </Page>
  );
}
