import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Modal } from './Bits';
import CoinIcon from './Coin';
import { api } from '../lib/api';
import { DEFAULT_PAY, DEPOSIT_COINS, f2, coinMeta } from '../lib/assets';
import { usePrices } from '../lib/prices';
import { useLimits, checkRange, rangeText } from '../lib/limits';

export function DepositModal({ onClose, onDone, say }) {
  const { prices } = usePrices();
  const [pay, setPay] = useState(DEFAULT_PAY);
  const lim = useLimits(); const [coin, setCoin] = useState(''); const [method, setMethod] = useState('');
  const [qty, setQty] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api.getSetting('pay', DEFAULT_PAY).then((p) => setPay({ coins: { ...DEFAULT_PAY.coins, ...(p.coins || {}) }, methods: { ...DEFAULT_PAY.methods, ...(p.methods || {}) } })).catch(() => {}); }, []);
  // Only show what the admin has switched on (and, for coins, given a wallet address). Everything else is hidden completely.
  const enabled = DEPOSIT_COINS.filter((c) => pay.coins[c] && pay.coins[c].on && (pay.coins[c].addr || '').trim());
  const methods = Object.keys(pay.methods).filter((k) => pay.methods[k].on);
  useEffect(() => { if (!method && !enabled.includes(coin)) { if (enabled.length) setCoin(enabled[0]); else if (methods.length) setMethod(methods[0]); } }, [pay]); // eslint-disable-line
  const m = method ? pay.methods[method] : null;
  const cfg = pay.coins[coin] || { net: '', addr: '' };
  const n = Number(qty) || 0; const usd = n * ((prices[coin] && prices[coin].price) || 1);
  const submit = async () => {
    if (!(n > 0)) return say(m ? 'Enter how much you paid.' : 'Enter how much you sent.');
    if (!m && !cfg.addr) return say('That address has not been set up yet.');
    const bad = checkRange(m ? n : usd, lim.dep_min, lim.dep_max, 'deposit'); if (bad) return say(bad);
    setBusy(true);
    try { await api.createDeposit(m ? { asset: 'USD', qty: n, method: m.name, dest: m.name } : { asset: coin, qty: n, method: 'crypto', dest: cfg.addr }); say('Got it. We will credit you as soon as it is confirmed.'); onDone(); onClose(); } catch (e) { say(e.message); }
    setBusy(false);
  };
  return (
    <Modal title="Deposit" onClose={onClose} max={500}>
      {!enabled.length && !methods.length ? (
        <div className="ink2" style={{ background: 'var(--tint)', borderRadius: 12, padding: 16, lineHeight: 1.55 }}>Deposits are not open right now. Please check back soon.</div>
      ) : (<>
      <div style={{ fontSize: 14, fontWeight: 600 }}>1. Pick how you want to pay</div>
      {enabled.length > 0 && <><div className="muted" style={{ fontSize: 12, letterSpacing: '.06em' }}>CRYPTO</div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{enabled.map((c) => <button key={c} className={'pill brand row' + (!method && coin === c ? ' on' : '')} style={{ gap: 8, padding: '0 14px 0 8px' }} onClick={() => { setCoin(c); setMethod(''); setQty(''); }}><CoinIcon sym={c} size={26} />{c}</button>)}</div></>}
      {methods.length > 0 && <><div className="muted" style={{ fontSize: 12, letterSpacing: '.06em' }}>{enabled.length ? 'OTHER WAYS TO PAY' : 'WAYS TO PAY'}</div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{methods.map((k) => <button key={k} className={'pill brand' + (method === k ? ' on' : '')} onClick={() => { setMethod(k); setQty(''); }}>{pay.methods[k].name}</button>)}</div></>}
      </>)}
      {(enabled.length > 0 || methods.length > 0) && (!m ? (<>
        <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>2. Send {coin} to this address</div>
        {cfg.addr ? (
          <div className="row" style={{ gap: 14, background: 'var(--bg)', borderRadius: 14, padding: 14, flexWrap: 'wrap' }}>
            <div style={{ background: '#fff', padding: 8, borderRadius: 8, flex: 'none' }}><QRCodeSVG value={cfg.addr} size={104} /></div>
            <div style={{ minWidth: 0, flex: '1 1 160px' }}><div className="muted" style={{ fontSize: 12 }}>{cfg.net}</div><div className="mono" style={{ fontSize: 13, wordBreak: 'break-all', marginTop: 4 }}>{cfg.addr}</div><button className="btn line sm" style={{ marginTop: 8 }} onClick={() => { try { navigator.clipboard.writeText(cfg.addr); } catch (e) {} say('Address copied'); }}>Copy address</button></div>
          </div>) : <div className="ink2" style={{ background: 'var(--tint)', borderRadius: 12, padding: 14, fontSize: 14, lineHeight: 1.5 }}>The {coin} address has not been set up yet. Please choose another option or check back soon.</div>}
        <div className="ink2" style={{ fontSize: 13, lineHeight: 1.5, background: 'var(--tint)', borderRadius: 10, padding: '10px 12px' }}>Send only {coin} on the network shown. Other coins sent here can be lost.</div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>3. How much did you send?</div>
        <div className="row"><input className="input" type="number" min="0" step="any" aria-label="Amount sent" value={qty} onChange={(e) => setQty(e.target.value)} /><span className="mono">{coin}</span></div>
        <div className="muted" style={{ fontSize: 14 }}>About <b className="mono" style={{ color: 'var(--ink)' }}>${f2(usd)}</b> at today's price{rangeText(lim.dep_min, lim.dep_max) ? ' · ' + rangeText(lim.dep_min, lim.dep_max) : ''}</div>
      </>) : (<>
        <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>2. Pay with {m.name}</div>
        <div className="ink2" style={{ fontSize: 14, lineHeight: 1.55, background: 'var(--bg)', borderRadius: 14, padding: 14, whiteSpace: 'pre-line' }}>{m.note || 'Payment details will show here.'}</div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>3. How much did you pay (USD)?</div>
        <div className="row"><input className="input" type="number" min="0" step="any" aria-label="Amount paid in dollars" value={qty} onChange={(e) => setQty(e.target.value)} /><span className="mono">USD</span></div>
        {rangeText(lim.dep_min, lim.dep_max) && <div className="muted" style={{ fontSize: 13 }}>{rangeText(lim.dep_min, lim.dep_max)}</div>}
      </>))}
      {(enabled.length > 0 || methods.length > 0) && <button className="btn lg" onClick={submit} disabled={busy}>{busy ? 'Sending…' : "I've paid"}</button>}
      {(enabled.length > 0 || methods.length > 0) && <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>Once we've checked your payment it shows in your balance, in the same coin and amount you sent.</p>}
    </Modal>
  );
}

export function WalletModal({ onClose, onConnected, say }) {
  const connect = async () => {
    try {
      const p = window.phantom && window.phantom.solana ? window.phantom.solana : window.solana;
      if (!p || !p.isPhantom) return say('Phantom not found. Install Phantom, then try again.');
      const r = await p.connect(); onConnected('Phantom|' + r.publicKey.toString());
      onClose();
    } catch (e) { say('Connection cancelled.'); }
  };
  return (
    <Modal title="Connect your wallet" onClose={onClose} max={420}>
      <button className="pill" style={{ minHeight: 56, borderRadius: 12, textAlign: 'left', padding: '0 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={connect}><span>Phantom</span><span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>Solana</span></button>
      <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>Connecting only shows us your public address. We never see your keys. To fund your account, use Deposit.</p>
    </Modal>
  );
}
