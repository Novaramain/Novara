import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Bits';
import { Page } from '../components/Shell';
import CoinIcon from '../components/Coin';
import ChartModal from '../components/ChartModal';
import { api } from '../lib/api';
import { usePeriod } from '../lib/period';

export default function Traders() {
  const period = usePeriod();
  const [list, setList] = useState([]); const [tab, setTab] = useState('All'); const [loading, setLoading] = useState(true); const [chart, setChart] = useState(null);
  useEffect(() => { api.getTraders().then((t) => { setList(t); setLoading(false); }).catch(() => setLoading(false)); }, []);
  const shown = list.filter((t) => tab === 'All' || t.market === tab);
  return (
    <Page>
      <div style={{ padding: '24px 0 20px' }}>
        <h1 style={{ fontSize: 'clamp(30px,7vw,48px)', letterSpacing: '-.025em' }}>Discover traders</h1>
        <p className="ink2" style={{ margin: '10px 0 0', fontSize: 18, maxWidth: 620 }}>Pick someone, see what they hold right now, and copy them with an amount you choose.</p>
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 10, paddingBottom: 24 }}>{['All', 'Crypto', 'Meme coins', 'Forex'].map((t) => <button key={t} className={'pill' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
      {loading && <p className="muted">Loading traders…</p>}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(340px,100%),1fr))', gap: 20, paddingBottom: 64 }}>
        {shown.map((t) => (
          <div key={t.id} className="card lift pad" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="between" style={{ flexWrap: 'nowrap' }}>
              <div className="row"><Avatar src={t.photo} name={t.name} size={48} /><div><div style={{ fontWeight: 600, fontSize: 17 }}>{t.name}</div><div className="muted" style={{ fontSize: 14 }}>{t.handle}</div></div></div>
              <span style={{ fontSize: 13, fontWeight: 600, padding: '6px 12px', borderRadius: 999, background: 'var(--tint)', color: 'var(--brand)', whiteSpace: 'nowrap' }}>{t.market}</span>
            </div>
            <div className="row" style={{ gap: 28, flexWrap: 'wrap' }}>
              <div><div className="muted" style={{ fontSize: 13 }}>{period}</div><div className={Number(t.gain) >= 0 ? 'up' : 'down'} style={{ fontFamily: "'Bricolage Grotesque'", fontSize: 30, fontWeight: 700 }}>{Number(t.gain) >= 0 ? '+' : '−'}{Math.abs(Number(t.gain)).toFixed(1)}%</div></div>
              <div><div className="muted" style={{ fontSize: 13 }}>Risk</div><div style={{ fontFamily: "'Bricolage Grotesque'", fontSize: 30, fontWeight: 700 }}>{t.risk}<span className="muted" style={{ fontSize: 15, fontWeight: 500 }}> / 10</span></div></div>
              <div><div className="muted" style={{ fontSize: 13 }}>Copiers</div><div style={{ fontFamily: "'Bricolage Grotesque'", fontSize: 30, fontWeight: 700 }}>{Number(t.copiers).toLocaleString('en-US')}</div></div>
            </div>
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
              <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Trading now</div>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{(t.trades || []).map((x, i) => <button key={i} aria-label={'Open ' + x.pair + ' chart'} onClick={() => setChart(x)} className="row" style={{ gap: 6, fontSize: 14, fontWeight: 600, padding: '5px 12px 5px 6px', borderRadius: 999, background: 'var(--bg)', cursor: 'pointer', color: 'inherit', border: 0 }}><CoinIcon sym={x.pair} size={22} />{x.pair}</button>)}</div>
            </div>
            <Link to={'/traders/' + t.id} className="btn" style={{ marginTop: 'auto' }}>View and copy</Link>
          </div>
        ))}
      </div>
      <div className="muted" style={{ paddingBottom: 40, fontSize: 13 }}>Copy trading carries risk. Past results do not predict future ones.</div>
      {chart && <ChartModal sym={chart.pair} entry={Number(chart.entry)} side={chart.side} onClose={() => setChart(null)} />}
    </Page>
  );
}
