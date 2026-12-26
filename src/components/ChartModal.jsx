import React, { useEffect, useMemo, useRef, useState } from 'react';
import CoinIcon from './Coin';
import { Modal } from './Bits';
import { usePrices } from '../lib/prices';
import { ALL_MARKETS, coinMeta, fPrice } from '../lib/assets';
import { RANGES, loadSeries } from '../lib/charts';

const L = 8, R = 78, T = 14, B = 26;

function fmtTime(ts, days) {
  const d = new Date(ts);
  if (days <= 1) return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  if (days <= 31) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function Chart({ pts, days, entry, side }) {
  const wrap = useRef(null); const ref = useRef(null); const [hover, setHover] = useState(null); const [W, setW] = useState(260);
  useEffect(() => { const el = wrap.current; if (!el) return undefined; const set = () => setW(Math.max(260, Math.round(el.clientWidth))); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, []);
  const H = W < 480 ? 250 : 290;
  const first = pts[0][1], last = pts[pts.length - 1][1], up = last >= first;
  const ys = pts.map((p) => p[1]).concat(entry ? [entry] : []);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * 0.08 || hi * 0.01 || 1; lo -= pad; hi += pad;
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0] || t0 + 1;
  const x = (t) => L + ((t - t0) / (t1 - t0 || 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
  const area = line + ` L${x(t1).toFixed(1)} ${H - B} L${L} ${H - B} Z`;
  const ticks = [0, 0.5, 1].map((f) => lo + (hi - lo) * f);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
    const tt = t0 + ((px - L) / (W - L - R)) * (t1 - t0); let best = 0, bd = Infinity;
    pts.forEach((p, i) => { const d = Math.abs(p[0] - tt); if (d < bd) { bd = d; best = i; } }); setHover(best);
  };
  const hp = hover != null ? pts[hover] : null;
  const col = up ? 'var(--up)' : 'var(--down)';
  return (
    <div ref={wrap} style={{ width: '100%', minWidth: 0, overflow: 'hidden' }}><svg ref={ref} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', color: col, touchAction: 'pan-y' }} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)} role="img" aria-label="Price chart">
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0.28" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((v, i) => (<g key={i}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" /><text x={W - R + 6} y={y(v) + 4} fontSize="11" fill="var(--mute)" fontFamily="monospace">{fPrice(v)}</text></g>))}
      <path d={area} fill="url(#cg)" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {entry > 0 && (<g><line x1={L} x2={W - R} y1={y(entry)} y2={y(entry)} stroke="var(--ink)" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.6" /><rect x={W - R + 2} y={y(entry) - 9} width={R - 4} height="18" rx="5" fill="var(--ink)" /><text x={W - R + 2 + (R - 4) / 2} y={y(entry) + 4} fontSize="11" textAnchor="middle" fill="var(--card, #fff)" fontFamily="monospace">{fPrice(entry)}</text></g>)}
      {[0, 0.5, 1].map((f, i) => <text key={i} x={L + f * (W - L - R)} y={H - 7} fontSize="11" fill="var(--mute)" textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>{fmtTime(t0 + (t1 - t0) * f, days)}</text>)}
      {hp && (<g pointerEvents="none">
        <line x1={x(hp[0])} x2={x(hp[0])} y1={T} y2={H - B} stroke="var(--mute)" strokeDasharray="3 3" />
        <circle cx={x(hp[0])} cy={y(hp[1])} r="4.5" fill="currentColor" stroke="var(--card, #fff)" strokeWidth="2" />
        <g transform={`translate(${Math.min(Math.max(x(hp[0]) - 70, L), W - R - 140)},${T})`}><rect width="140" height="38" rx="8" fill="var(--ink)" opacity="0.92" /><text x="10" y="16" fontSize="12.5" fill="var(--card, #fff)" fontFamily="monospace" fontWeight="700">${fPrice(hp[1])}</text><text x="10" y="31" fontSize="11" fill="var(--card, #fff)" opacity="0.8">{fmtTime(hp[0], days) + (days <= 1 ? '' : days <= 31 ? ', ' + new Date(hp[0]).getFullYear() : '')}</text></g>
      </g>)}
    </svg></div>);
}

// Opens a market chart for a coin or forex pair. `entry` and `side` are optional: they draw a trader's entry line.
export default function ChartModal({ sym, entry, side, onClose }) {
  const { prices } = usePrices(); const m = ALL_MARKETS.find((x) => x.sym === sym) || coinMeta(sym);
  const kind = sym.includes('/') ? 'forex' : 'crypto'; const ranges = RANGES[kind];
  const [days, setDays] = useState(kind === 'forex' ? 30 : 7);
  const [data, setData] = useState(null);
  const now = (prices[sym] && prices[sym].price) || m.base || 0; const chg = (prices[sym] && prices[sym].chg) || 0;
  useEffect(() => { let on = true; setData(null); loadSeries(sym, days, now).then((d) => { if (on) setData(d); }); return () => { on = false; }; }, [sym, days]); // eslint-disable-line
  const stats = useMemo(() => {
    if (!data) return null; const v = data.points.map((p) => p[1]); const a = v[0], b = v[v.length - 1];
    return { chg: ((b - a) / a) * 100, hi: Math.max(...v), lo: Math.min(...v) };
  }, [data]);
  const pnl = entry > 0 && now ? ((now - entry) / entry) * 100 * (side === 'Sell' ? -1 : 1) : null;
  return (
    <Modal title={sym} onClose={onClose} max={720}>
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div className="row" style={{ gap: 12 }}><CoinIcon sym={sym} size={44} /><div><div className="muted" style={{ fontSize: 14 }}>{m.name}</div><div className="mono" style={{ fontSize: 30 }}>${fPrice(now)}</div></div></div>
        <div className={'mono ' + (chg >= 0 ? 'up' : 'down')} style={{ fontSize: 16 }}>{chg >= 0 ? '+' : '−'}{Math.abs(chg).toFixed(2)}% <span className="muted" style={{ fontSize: 13 }}>24h</span></div>
      </div>
      <div className="row" style={{ gap: 8 }}>{ranges.map(([n, d]) => <button key={n} className={'pill' + (days === d ? ' on' : '')} onClick={() => setDays(d)}>{n}</button>)}</div>
      <div style={{ minHeight: 200 }}>{entry > 0 && data && <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>Dashed line: where the trader got in</div>}{!data ? <div className="muted" style={{ padding: '80px 0', textAlign: 'center' }}>Loading chart…</div> : <Chart pts={data.points} days={days} entry={entry} side={side} />}</div>
      {data && data.sample && <div style={{ fontSize: 13, background: 'var(--tint)', borderRadius: 10, padding: '10px 12px', lineHeight: 1.5 }}>Sample chart. The live price history could not be loaded right now, so this line is only an illustration. Try again in a moment.</div>}
      {stats && !data.sample && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: 10 }}>
          {[['Change', (stats.chg >= 0 ? '+' : '−') + Math.abs(stats.chg).toFixed(2) + '%', stats.chg >= 0 ? 'up' : 'down'], ['High', '$' + fPrice(stats.hi), ''], ['Low', '$' + fPrice(stats.lo), '']].map(([a, b, c]) => <div key={a} style={{ background: 'var(--bg)', borderRadius: 12, padding: '10px 14px' }}><div className="muted" style={{ fontSize: 12 }}>{a} ({ranges.find((r) => r[1] === days)[0]})</div><div className={'mono ' + c} style={{ fontSize: 16 }}>{b}</div></div>)}
        </div>)}
      {entry > 0 && <div className="ink2" style={{ fontSize: 14, lineHeight: 1.5, background: 'var(--bg)', borderRadius: 12, padding: '10px 14px' }}>Trader's {side || 'Buy'} entry: <b className="mono" style={{ color: 'var(--ink)' }}>${fPrice(entry)}</b> · now <b className="mono" style={{ color: 'var(--ink)' }}>${fPrice(now)}</b>{pnl != null && <> · <b className={'mono ' + (pnl >= 0 ? 'up' : 'down')}>{pnl >= 0 ? '+' : '−'}{Math.abs(pnl).toFixed(1)}%</b> on this trade</>}</div>}
      <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>{kind === 'forex' ? 'Daily rates from the European Central Bank.' : 'Prices in USD from CoinGecko.'} Past moves do not predict future ones.</p>
    </Modal>);
}
