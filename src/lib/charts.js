import { COINS } from './assets';

// Price history for the charts. Crypto from CoinGecko, forex from Frankfurter (European Central Bank rates).
// If a feed can't be reached we draw a clearly labelled sample line instead, so the chart never just breaks.
export const RANGES = {
  crypto: [['1D', 1], ['1W', 7], ['1M', 30], ['1Y', 365]],
  forex: [['1W', 7], ['1M', 30], ['1Y', 365]],
};
const cache = new Map();

function timeout(ms) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }
function thin(pts, max = 220) { if (pts.length <= max) return pts; const step = pts.length / max; const out = []; for (let i = 0; i < max; i++) out.push(pts[Math.floor(i * step)]); out.push(pts[pts.length - 1]); return out; }
const ymd = (d) => d.toISOString().slice(0, 10);

export function sampleSeries(sym, endPrice, days) {
  let h = 0; for (let i = 0; i < sym.length; i++) h = (h * 31 + sym.charCodeAt(i)) % 100003;
  const rnd = () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
  const n = 120; const vol = sym === 'USDT' || sym === 'USDC' ? 0.0003 : sym.includes('/') ? 0.002 : 0.012;
  const vals = [endPrice]; for (let i = 1; i < n; i++) vals.unshift(vals[0] / (1 + (rnd() - 0.5) * vol * 2));
  const now = Date.now(); const span = days * 86400000;
  return vals.map((v, i) => [now - span + (span * i) / (n - 1), v]);
}

export async function loadSeries(sym, days, endPrice) {
  const key = sym + ':' + days; const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60000) return hit.val;
  let val;
  try {
    if (sym.includes('/')) {
      const [a, b] = sym.split('/'); const base = a, quote = b;
      const end = new Date(), start = new Date(Date.now() - days * 86400000);
      let j = null;
      for (const host of ['https://api.frankfurter.dev/v1', 'https://api.frankfurter.app']) {
        try { const r = await fetch(`${host}/${ymd(start)}..${ymd(end)}?base=${base}&symbols=${quote}`, { signal: timeout(7000) }); if (r.ok) { j = await r.json(); break; } } catch (e) {}
      }
      if (!j || !j.rates) throw new Error('forex');
      const pts = Object.keys(j.rates).sort().map((d) => [Date.parse(d + 'T12:00:00Z'), j.rates[d][quote]]).filter((x) => x[1]);
      if (pts.length < 2) throw new Error('forex-short');
      val = { points: pts, sample: false };
    } else {
      const c = COINS.find((x) => x.sym === sym); if (!c) throw new Error('coin');
      const r = await fetch(`https://api.coingecko.com/api/v3/coins/${c.id}/market_chart?vs_currency=usd&days=${days}`, { signal: timeout(8000) });
      if (!r.ok) throw new Error('crypto');
      const j = await r.json(); const pts = (j.prices || []).filter((x) => x[1]);
      if (pts.length < 2) throw new Error('crypto-short');
      val = { points: thin(pts), sample: false };
    }
  } catch (e) {
    val = { points: sampleSeries(sym, endPrice || 1, days), sample: true };
  }
  cache.set(key, { at: Date.now(), val }); return val;
}
