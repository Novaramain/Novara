import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from './Bits';
import CoinIcon from './Coin';
import { useApp } from '../App';
import { loadAddrs } from '../lib/prefs';
import { api } from '../lib/api';
import { COINS, DEFAULT_PAY, coinMeta, f2, fQty, fPrice } from '../lib/assets';
import { usePrices } from '../lib/prices';

const priceOf = (prices, sym) => (sym === 'USD' ? 1 : (prices[sym] && prices[sym].price) || coinMeta(sym).base || 0);
const floor8 = (x) => Math.floor(x * 1e8) / 1e8;

// How much of a coin the user is free to move: their balance, minus money that is tied up in copied trades.
function maxFor(sym, bal, prices, availUsd) {
  const p = priceOf(prices, sym); if (!p) return 0;
  return floor8(Math.max(0, Math.min(bal[sym] || 0, availUsd / p)));
}

export function SwapModal({ bal, availUsd, from0, onClose, onDone, say }) {
  const { prices, live } = usePrices();
  const held = Object.keys(bal).filter((k) => bal[k] > 0);
  const [from, setFrom] = useState(from0 && held.includes(from0) ? from0 : held.includes('USDT') ? 'USDT' : held[0] || 'USDT');
  const [to, setTo] = useState(from0 === 'USDT' || !from0 ? 'BTC' : 'USDT');
  const [qty, setQty] = useState(''); const [busy, setBusy] = useState(false);
  const targets = COINS.map((c) => c.sym).filter((s) => s !== from);
  useEffect(() => { if (to === from) setTo(targets[0]); }, [from]); // eslint-disable-line
  const pf = priceOf(prices, from), pt = priceOf(prices, to);
  const n = Number(qty) || 0; const out = pt ? floor8((n * pf) / pt) : 0;
  const max = maxFor(from, bal, prices, availUsd);
  const submit = async () => {
    if (!live) return say('Live prices are not available right now, so swaps are paused. Try again in a moment.');
    if (!(n > 0)) return say('Enter how much to swap.');
    if (n > (bal[from] || 0) + 1e-12) return say('You only have ' + fQty(bal[from] || 0) + ' ' + from + '.');
    if (n > max + 1e-12) return say('Some of your money is tied up in copied trades. Stop a copy first, or swap less.');
    if (!(out > 0)) return say('That amount is too small to swap.');
    setBusy(true);
    try { await api.swapCoins({ from, to, fromQty: n, toQty: out }); say('Swapped ' + fQty(n) + ' ' + from + ' for ' + fQty(out) + ' ' + to); onDone(); onClose(); } catch (e) { say(e.message); }
    setBusy(false);
  };
  if (!held.length) return <Modal title="Swap coins" onClose={onClose} max={460}><p className="ink2" style={{ margin: 0, lineHeight: 1.5 }}>You have nothing to swap yet. Deposit first, then come back.</p></Modal>;
  return (
    <Modal title="Swap coins" onClose={onClose} max={460}>
      <div><label className="label" htmlFor="sw-from">You pay</label>
        <div className="row"><CoinIcon sym={from} size={32} /><select id="sw-from" className="input" style={{ width: 120 }} value={from} onChange={(e) => { setFrom(e.target.value); setQty(''); }}>{held.map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <input className="input" style={{ flex: 1, minWidth: 0 }} type="number" min="0" step="any" aria-label="Amount to swap" placeholder="0.00" value={qty} onChange={(e) => setQty(e.target.value)} />
          <button className="btn line sm" onClick={() => setQty(String(max))}>Max</button></div>
        <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>You have {fQty(bal[from] || 0)} {from}{max < (bal[from] || 0) ? ' (' + fQty(max) + ' free to use)' : ''}</div></div>
      <div className="row" style={{ justifyContent: 'center' }}><button className="pill" aria-label="Flip coins" onClick={() => { if (held.includes(to)) { setFrom(to); setTo(from); setQty(''); } else say('You do not hold ' + to + ' yet, so it cannot be the coin you pay with.'); }}>⇅</button></div>
      <div><label className="label" htmlFor="sw-to">You get</label>
        <div className="row"><CoinIcon sym={to} size={32} /><select id="sw-to" className="input" style={{ width: 120 }} value={to} onChange={(e) => setTo(e.target.value)}>{targets.map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <div className="mono" style={{ flex: 1, fontSize: 22, color: out > 0 ? 'var(--up)' : 'var(--mute)' }}>{out > 0 ? fQty(out) : '0.00'}</div></div></div>
      <div className="ink2" style={{ background: 'var(--bg)', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.6 }}>
        1 {to} = <b className="mono" style={{ color: 'var(--ink)' }}>${fPrice(pt)}</b> · 1 {from} = <b className="mono" style={{ color: 'var(--ink)' }}>${fPrice(pf)}</b><br />
        {n > 0 && <>You pay about <b className="mono" style={{ color: 'var(--ink)' }}>${f2(n * pf)}</b></>}
      </div>
      {!live && <div style={{ fontSize: 13, color: 'var(--down)' }}>Live prices are not loading right now. Swaps are paused until they are.</div>}
      <button className="btn lg" onClick={submit} disabled={busy || !live}>{busy ? 'Swapping…' : 'Swap now'}</button>
      <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>Swaps use today's live price and happen straight away. The coin you get shows in "Your coins" at its real value.</p>
    </Modal>);
}

export function WithdrawModal({ bal, availUsd, onClose, onDone, say }) {
  const { prices } = usePrices(); const { user } = useApp(); const saved = loadAddrs(user.id);
  const held = Object.keys(bal).filter((k) => bal[k] > 0 && k !== 'USD');
  const [coin, setCoin] = useState(held.includes('USDT') ? 'USDT' : held[0] || 'USDT');
  const [qty, setQty] = useState(''); const [addr, setAddr] = useState(''); const [net, setNet] = useState('');
  const [pay, setPay] = useState(DEFAULT_PAY); const [busy, setBusy] = useState(false);
  useEffect(() => { api.getSetting('pay', DEFAULT_PAY).then((p) => setPay({ coins: { ...DEFAULT_PAY.coins, ...(p.coins || {}) } })).catch(() => {}); }, []);
  const hint = useMemo(() => (pay.coins[coin] && pay.coins[coin].net) || '', [pay, coin]);
  useEffect(() => { setNet(hint); }, [hint]);
  const n = Number(qty) || 0; const p = priceOf(prices, coin); const max = maxFor(coin, bal, prices, availUsd);
  const submit = async () => {
    if (!(n > 0)) return say('Enter how much to withdraw.');
    if (n > (bal[coin] || 0) + 1e-12) return say('You only have ' + fQty(bal[coin] || 0) + ' ' + coin + '.');
    if (n > max + 1e-12) return say('Some of your money is tied up in copied trades. Stop a copy first, or withdraw less.');
    if (addr.trim().length < 10) return say('Paste the wallet address you want it sent to.');
    setBusy(true);
    try { await api.requestWithdrawal({ asset: coin, qty: n, address: addr.trim(), network: net.trim() }); say('Withdrawal request sent. It shows as Waiting until it is paid out.'); onDone(); onClose(); } catch (e) { say(e.message); }
    setBusy(false);
  };
  if (!held.length) return <Modal title="Withdraw" onClose={onClose} max={480}><p className="ink2" style={{ margin: 0, lineHeight: 1.5 }}>{bal.USD > 0 ? 'Your balance is in US dollars. Swap it into a coin first, then withdraw.' : 'You have nothing to withdraw yet.'}</p></Modal>;
  return (
    <Modal title="Withdraw" onClose={onClose} max={480}>
      <div><label className="label" htmlFor="wd-coin">Coin to withdraw</label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }} id="wd-coin">{held.map((k) => <button key={k} className={'pill brand row' + (coin === k ? ' on' : '')} style={{ gap: 8, padding: '0 14px 0 8px' }} onClick={() => { setCoin(k); setQty(''); }}><CoinIcon sym={k} size={26} />{k}</button>)}</div></div>
      <div><label className="label" htmlFor="wd-amt">Amount</label>
        <div className="row"><input id="wd-amt" className="input" style={{ flex: 1, minWidth: 0 }} type="number" min="0" step="any" placeholder="0.00" value={qty} onChange={(e) => setQty(e.target.value)} /><span className="mono">{coin}</span><button className="btn line sm" onClick={() => setQty(String(max))}>Max</button></div>
        <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>You have {fQty(bal[coin] || 0)} {coin}{n > 0 ? ' · about $' + f2(n * p) : ''}</div></div>
      <div><label className="label" htmlFor="wd-addr">Send to this wallet address</label>{saved.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>{saved.map((a, i) => <button key={i} type="button" className="pill" style={{ minHeight: 36, fontSize: 13 }} onClick={() => { setAddr(a.addr); if (held.includes(a.coin)) setCoin(a.coin); }}>{a.label}</button>)}</div>}<input id="wd-addr" className="input mono" placeholder="Paste your wallet address" value={addr} onChange={(e) => setAddr(e.target.value)} /></div>
      <div><label className="label" htmlFor="wd-net">Network</label><input id="wd-net" className="input" placeholder="For example Bitcoin network" value={net} onChange={(e) => setNet(e.target.value)} /></div>
      <div className="ink2" style={{ fontSize: 13, lineHeight: 1.5, background: 'var(--tint)', borderRadius: 10, padding: '10px 12px' }}>Check the address and network twice. Coins sent to a wrong address cannot be brought back.</div>
      <button className="btn lg" onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Request withdrawal'}</button>
      <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>The amount leaves your balance now and is held while we check and send it. If we cannot send it, it goes back to your balance.</p>
    </Modal>);
}
