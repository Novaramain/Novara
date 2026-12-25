import { useEffect, useState } from 'react';
import { COINS, FOREX } from './assets';

// One shared price store. Crypto from CoinGecko, forex from open.er-api.com.
// If the network call fails we fall back to sample prices that drift a little, and say so (live = false).
const store = { prices: {}, live: false, listeners: new Set(), started: false, tick: 0 };
COINS.forEach((c) => (store.prices[c.sym] = { price: c.base, chg: c.chg }));
FOREX.forEach((f) => (store.prices[f.sym] = { price: f.base, chg: f.chg }));
store.prices.USD = { price: 1, chg: 0 };
const emit = () => store.listeners.forEach((l) => l({ ...store.prices }, store.live));

async function pull() {
  try {
    const ids = COINS.map((c) => c.id).join(',');
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
    if (!r.ok) throw new Error('crypto');
    const j = await r.json();
    COINS.forEach((c) => { const x = j[c.id]; if (x && x.usd) store.prices[c.sym] = { price: x.usd, chg: x.usd_24h_change ?? 0 }; });
    store.live = true;
    try {
      const fr = await fetch('https://open.er-api.com/v6/latest/USD');
      const fj = await fr.json();
      if (fj && fj.rates) FOREX.forEach((f) => { try { const p = f.calc(fj.rates); if (p && isFinite(p)) store.prices[f.sym] = { price: p, chg: store.prices[f.sym].chg }; } catch (e) {} });
    } catch (e) {}
  } catch (e) {
    store.live = false;
  }
  emit();
}
function wiggle() {
  if (store.live) return;
  store.tick++;
  const next = {};
  Object.keys(store.prices).forEach((k) => {
    const p = store.prices[k]; if (k === 'USD' || k === 'USDT' || k === 'USDC') { next[k] = p; return; }
    const m = [...COINS, ...FOREX].find((x) => x.sym === k); const base = m ? m.base : p.price;
    next[k] = { price: base * (1 + Math.sin(store.tick * 0.7 + k.length * 1.3) * 0.0015), chg: p.chg };
  });
  store.prices = next; emit();
}
function start() {
  if (store.started) return; store.started = true;
  pull(); setInterval(pull, 30000); setInterval(wiggle, 2500);
}
export function usePrices() {
  const [s, set] = useState({ prices: store.prices, live: store.live });
  useEffect(() => {
    const l = (prices, live) => set({ prices, live });
    store.listeners.add(l); start(); l({ ...store.prices }, store.live);
    return () => store.listeners.delete(l);
  }, []);
  return s;
}
