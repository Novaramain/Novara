import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Nav, Avatar } from '../components/Bits';
import CoinIcon from '../components/Coin';
import { usePeriod } from '../lib/period';
import { ALL_MARKETS, COINS, f2, fPrice } from '../lib/assets';
import { usePrices } from '../lib/prices';
import { api } from '../lib/api';
import ChartModal from '../components/ChartModal';

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return ref;
}
const Reveal = ({ children, style, className = '' }) => { const r = useReveal(); return <div ref={r} className={'reveal ' + className} style={style}>{children}</div>; };

export default function Home() {
  const { prices } = usePrices(); const period = usePeriod();
  const [amount, setAmount] = useState(500);
  const [traders, setTraders] = useState([]); const [chart, setChart] = useState(null);
  useEffect(() => { api.getTraders().then(setTraders).catch(() => {}); }, []);
  const candles = useMemo(() => { let h = 7; return Array.from({ length: 34 }, (_, i) => { h = (h * 9301 + 49297) % 233280; const r = h / 233280; const hh = 14 + Math.round(r * 34); const tp = 8 + Math.round(((Math.sin(i * 0.45) + 1) / 2) * (70 - hh)); return { up: (i * 7) % 5 !== 0, top: tp, h: hh, delay: -(i % 9) * 0.31 }; }); }, []);
  const ticker = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'BONK', 'PEPE', 'EUR/USD', 'GBP/USD', 'USD/JPY'].map((s) => ({ sym: s, ...(prices[s] || { price: 0, chg: 0 }) }));
  const maya = traders[0];
  const split = [['Bitcoin', 35], ['Solana', 25], ['Ethereum', 22], ['EUR/USD', 18]];
  const btc = prices.BTC || { chg: 0 };
  const tk = (c, k) => (
    <span key={k} className="row mono" role="button" tabIndex={0} aria-label={'Open ' + c.sym + ' chart'} onKeyDown={(e) => { if (e.key === 'Enter') setChart(c.sym); }} onClick={() => setChart(c.sym)} style={{ gap: 10, whiteSpace: 'nowrap', cursor: 'pointer' }}><CoinIcon sym={c.sym} size={22} /><b>{c.sym}</b><span className="muted">${fPrice(c.price)}</span><span className={c.chg >= 0 ? 'up' : 'down'}>{c.chg >= 0 ? '+' : '−'}{Math.abs(c.chg).toFixed(1)}%</span></span>
  );
  return (
    <div>
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="hero-orb" style={{ width: 480, height: 480, left: -120, top: 40 }} />
        <div className="hero-orb" style={{ width: 420, height: 420, right: -80, top: 240, animationDelay: '-5s' }} />
        <div className="hero-grid" />
        <svg className="cross" aria-hidden="true" width="46" height="110" viewBox="0 0 60 140"><path className="flame" d="M22 84 Q30 140 38 84Z" fill="#FFB347" /><path d="M30 2 C46 22 48 52 44 84 H16 C12 52 14 22 30 2Z" fill="var(--ink)" /><circle cx="30" cy="42" r="8" fill="var(--brand)" /><path d="M16 66 L4 90 L18 84Z M44 66 L56 90 L42 84Z" fill="var(--brand)" /></svg>
        <div className="wrap" style={{ position: 'relative' }}>
          <Nav />
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 48, padding: '40px 0 72px' }}>
            <div style={{ flex: '1 1 460px', display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="mono row" style={{ width: 'max-content', gap: 8, fontSize: 13, color: 'var(--brand)', padding: '6px 12px', borderRadius: 999, background: 'var(--tint)' }}><i className="live-dot" />markets open, 24/7</div>
              <h1 style={{ fontSize: 'clamp(40px,10vw,70px)', lineHeight: 1, letterSpacing: '-.035em', fontWeight: 700 }}>Not sure what to buy? Copy someone who is.</h1>
              <p className="ink2" style={{ margin: 0, fontSize: 20, lineHeight: 1.5, maxWidth: 500 }}>Pick a trader, put in some money, and whatever they do, your account does too. Crypto, meme coins, forex. All in dollars.</p>
              <div className="row" style={{ flexWrap: 'wrap' }}><Link to="/signup" className="btn lg">Create free account</Link><Link to="/traders" className="btn lg ghost">Look at traders first</Link></div>
              <div className="row" style={{ gap: 14, flexWrap: 'wrap' }}>
                <div className="row" style={{ gap: 0 }}>{traders.slice(0, 6).map((t) => <img key={t.id} src={t.photo} alt="" className="avatar" style={{ width: 44, height: 44, border: '3px solid var(--bg)', marginLeft: -10 }} />)}</div>
                <span className="ink2" style={{ fontSize: 14, lineHeight: 1.4 }}>Traders you can copy.<br /><span className="muted">You can lose money. Always.</span></span>
              </div>
            </div>
            <div style={{ flex: '1 1 400px', maxWidth: 520, position: 'relative', minHeight: 470 }}>
              <div className="float1 dark" style={{ position: 'absolute', left: 0, right: 30, top: 0, borderRadius: 24, padding: 26, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 30px 60px -28px rgba(0,0,0,.6)' }}>
                <div className="between"><div className="row"><Avatar src={maya && maya.photo} name="Maya Reyes" size={46} /><div><div style={{ fontWeight: 600, fontSize: 17 }}>{maya ? maya.name : 'Maya Reyes'}</div><div style={{ fontSize: 14, color: '#A9C4B6' }}>{maya ? maya.handle : '@maya_swings'}</div></div></div><span className="row" style={{ gap: 8, fontSize: 13, color: '#A9C4B6' }}><i className="live-dot" style={{ background: '#5FE3A1' }} />Trading now</span></div>
                <div className="row" style={{ alignItems: 'flex-end', gap: 24 }}><div><div style={{ fontSize: 13, color: '#A9C4B6' }}>{period}</div><div className="mono" style={{ fontSize: 34, color: '#5FE3A1' }}>+{maya ? Number(maya.gain).toFixed(1) : '38.4'}%</div></div><div><div style={{ fontSize: 13, color: '#A9C4B6' }}>Copiers</div><div className="mono" style={{ fontSize: 34 }}>{maya ? Number(maya.copiers).toLocaleString('en-US') : '2,184'}</div></div></div>
                <svg viewBox="0 0 400 80" width="100%" height="80" role="img" aria-label="Line going up over a year"><path className="draw" pathLength="1" d="M0 66 L36 60 L72 64 L108 48 L144 52 L180 36 L216 42 L252 26 L288 30 L324 16 L360 20 L400 6" fill="none" stroke="#5FE3A1" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /></svg>
              </div>
              <div className="coin float2" aria-hidden="true" style={{ right: -6, top: -18, background: 'transparent', boxShadow: 'none' }}><CoinIcon sym="BTC" size={52} /></div>
              <div className="coin float1" aria-hidden="true" style={{ left: -18, top: 140, background: 'transparent', boxShadow: 'none' }}><CoinIcon sym="USDT" size={52} /></div>
              <div className="coin float2" aria-hidden="true" style={{ right: -14, top: 210, background: 'transparent', boxShadow: 'none' }}><CoinIcon sym="SOL" size={52} /></div>
              <div className="float2 card" style={{ position: 'absolute', right: 0, bottom: 10, width: 230, padding: 18, display: 'flex', flexDirection: 'column', gap: 6, boxShadow: '0 24px 40px -24px rgba(0,0,0,.4)' }}><div className="muted" style={{ fontSize: 13 }}>Example: you copied</div><div style={{ fontWeight: 600 }}>Daniel Kovac</div><div className="mono up" style={{ fontSize: 22 }}>$250.00</div></div>
              <div className="float1" style={{ position: 'absolute', left: -10, bottom: 0, background: 'var(--brand)', color: 'var(--onbrand)', borderRadius: 16, padding: '14px 18px', fontWeight: 600, fontSize: 15, animationDelay: '-2s' }}>BTC is {btc.chg >= 0 ? 'up' : 'down'} {Math.abs(btc.chg).toFixed(1)}% today</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', background: 'var(--card)', overflow: 'hidden', padding: '16px 0' }}>
        <div className="marq" style={{ fontSize: 15 }}>{ticker.map((c, i) => tk(c, i))}{ticker.map((c, i) => tk(c, 'b' + i))}</div>
      </div>

      <div className="wrap">
        <Reveal className="card pad" style={{ marginTop: 72, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="between"><b>BTC / USD</b><span className="mono muted" style={{ fontSize: 14 }}>for show</span></div>
          <div aria-hidden="true" style={{ display: 'flex', gap: 5, height: 150 }}>{candles.map((c, i) => <div key={i} className="candle" style={{ color: c.up ? 'var(--up)' : 'var(--down)', animationDelay: c.delay + 's' }}><i /><b style={{ top: c.top + '%', height: c.h + '%' }} /></div>)}</div>
        </Reveal>

        <Reveal style={{ padding: '96px 0 40px', display: 'flex', flexDirection: 'column', gap: 36 }}>
          <h2 style={{ fontSize: 'clamp(30px,6vw,46px)', letterSpacing: '-.025em', maxWidth: 620 }}>Three steps. Honestly that's it.</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 20 }}>
            {[['01', 'Find someone', "Scroll through traders. See what they're holding right now, how they did, how wild they get."], ['02', 'Pick an amount', "Start with $100 if you like. Set a stop so a bad run can't eat everything."], ['03', 'Let it run', 'They buy, you buy. They sell, you sell. Stop whenever you want.']].map(([n, t, d]) => (
              <div key={n} className="card lift" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 14, borderRadius: 22 }}><div className="mono" style={{ color: 'var(--brand)' }}>{n}</div><h3 style={{ fontSize: 27 }}>{t}</h3><p className="ink2" style={{ margin: 0, lineHeight: 1.55 }}>{d}</p></div>
            ))}
          </div>
        </Reveal>

        <Reveal className="dark" style={{ margin: '40px 0 80px', borderRadius: 28, padding: 'clamp(22px,5vw,48px)', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center' }}>
          <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 14 }}><h2 style={{ fontSize: 38, letterSpacing: '-.02em' }}>Slide it. See the split.</h2><p style={{ margin: 0, color: '#B5CBBE', lineHeight: 1.55, maxWidth: 420 }}>Say you copy a trader whose money is split across their open trades. This shows where each dollar would sit. An example, not a promise.</p></div>
          <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div className="between" style={{ alignItems: 'baseline' }}><label htmlFor="amt" style={{ color: '#B5CBBE' }}>Amount</label><span className="mono" style={{ fontSize: 36, color: '#5FE3A1' }}>${amount.toLocaleString('en-US')}</span></div>
            <input id="amt" type="range" min="50" max="5000" step="50" value={amount} onChange={(e) => setAmount(Number(e.target.value))} style={{ width: '100%', accentColor: '#5FE3A1', height: 32 }} />
            {split.map(([n, p]) => (<div key={n} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><div className="between"><span>{n}</span><span className="mono">${f2(amount * p / 100)}</span></div><div style={{ height: 8, borderRadius: 99, background: '#1F4636', overflow: 'hidden' }}><div style={{ height: '100%', width: p + '%', background: '#5FE3A1', borderRadius: 99 }} /></div></div>))}
          </div>
        </Reveal>

        <Reveal className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 20, paddingBottom: 96 }}>
          <Link to="/traders" className="lift" style={{ background: 'var(--brand)', color: 'var(--onbrand)', border: '1.5px solid var(--brand)', borderRadius: 22, padding: 32, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 200 }}><h3 style={{ fontSize: 32 }}>Crypto</h3><p style={{ margin: 0, lineHeight: 1.55 }}>Bitcoin, Ethereum, Solana and the rest. Connect your wallet, or fund by sending coins.</p></Link>
          <Link to="/traders" className="lift" style={{ background: 'var(--tint)', border: '1.5px solid var(--line)', borderRadius: 22, padding: 32, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 200 }}><h3 style={{ fontSize: 32 }}>Meme coins</h3><p className="ink2" style={{ margin: 0, lineHeight: 1.55 }}>Fast and risky. Watch the people who get in early, and when they get out.</p></Link>
          <Link to="/traders" className="card lift" style={{ borderRadius: 22, padding: 32, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 200 }}><h3 style={{ fontSize: 32 }}>Forex</h3><p className="ink2" style={{ margin: 0, lineHeight: 1.55 }}>Currency pairs, copied from people who've done it for years.</p></Link>
        </Reveal>

        <Reveal style={{ paddingBottom: 80, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h2 style={{ fontSize: 'clamp(26px,5vw,36px)', letterSpacing: '-.02em' }}>Any coin you like.</h2>
          <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>{[...COINS.map((c) => c.sym), 'EUR/USD', 'GBP/USD', 'USD/JPY'].map((c) => <span key={c} className="chip mono">{c}</span>)}</div>
        </Reveal>
        <div className="muted" style={{ padding: '0 0 48px', fontSize: 13, lineHeight: 1.6, maxWidth: 760 }}>Copy trading carries risk. You can lose some or all of the money you put in, and past results do not predict future ones. [LEGAL ENTITY, LICENCE NUMBER AND FULL RISK WARNING GO HERE]</div>
      </div>
      {chart && <ChartModal sym={chart} onClose={() => setChart(null)} />}
    </div>
  );
}
