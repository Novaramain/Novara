import React from 'react';
import CoinIcon from './Coin';
import { fPrice } from '../lib/assets';

const Table = ({ rows, prices, onOpen }) => (
  <div style={{ minWidth: 0 }}>
    <div className="mk-h"><span /><span>Name</span><span style={{ textAlign: 'right' }}>Price (USD)</span><span className="h-chg" style={{ textAlign: 'right' }}>24h</span></div>
    {rows.map((m) => { const p = prices[m.sym] || { price: m.base, chg: 0 }; const c = p.chg; const k = c > 0 ? 'up' : c < 0 ? 'down' : 'flat'; const t = (c >= 0 ? '+' : '−') + Math.abs(c).toFixed(2) + '%'; return (
      <button key={m.sym} className="mk" aria-label={'Open ' + m.sym + ' chart'} onClick={() => onOpen(m.sym)}>
        <div style={{ width: 48, display: 'flex', alignItems: 'center' }}><CoinIcon sym={m.sym} size={42} /></div>
        <div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.25 }}>{m.sym}</div><div className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</div></div>
        <div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 15, whiteSpace: 'nowrap' }}>${fPrice(p.price)}</div><div className={'mono chg-m ' + (k === 'down' ? 'down' : k === 'up' ? 'up' : 'muted')}>{t}</div></div>
        <div className={'mono chg ' + k}>{t}</div>
      </button>); })}
  </div>
);

export default function MarketsCard({ list, prices, live, tab, setTab, onOpen }) {
  const half = Math.ceil(list.length / 2);
  return (
    <div className="card" style={{ padding: '6px 22px 18px', marginBottom: 20 }}>
      <div className="between" style={{ padding: '18px 0 12px' }}>
        <div className="row" style={{ flexWrap: 'wrap' }}><h2 style={{ fontSize: 24 }}>Markets</h2><span className="row muted" style={{ gap: 8, fontSize: 13 }}><i className="live-dot" />{live ? 'Live prices in USD' : 'Sample prices (live feed unavailable)'}</span></div>
        <div className="row" style={{ gap: 8 }}>{['All', 'Crypto', 'Forex'].map((n) => <button key={n} className={'pill' + (tab === n ? ' on' : '')} onClick={() => setTab(n)}>{n}</button>)}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,440px),1fr))', columnGap: 48, alignItems: 'start' }}>
        <Table rows={list.slice(0, half)} prices={prices} onOpen={onOpen} />
        {list.length > 1 && <Table rows={list.slice(half)} prices={prices} onOpen={onOpen} />}
      </div>
    </div>
  );
}
