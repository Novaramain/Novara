import React, { useState } from 'react';
import { LOGO_COINS, FLAG_OF, coinMeta } from '../lib/assets';

const badge = (sym, size, color) => (
  <div aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', background: color, color: '#0A2A1E', fontWeight: 700, fontSize: Math.max(9, size * (sym.length > 3 ? 0.26 : 0.3)), letterSpacing: '-.02em' }}>{size < 30 ? sym.slice(0, 1) : sym.length > 4 ? sym.slice(0, 4) : sym}</div>
);

// Round logo for a coin, two overlapping flags for a forex pair, or a coloured letter badge when there is no logo file.
export default function CoinIcon({ sym, size = 42 }) {
  const [bad, setBad] = useState(false);
  const color = coinMeta(sym).color;
  if (sym.includes('/')) {
    const [a, b] = sym.split('/'); const fa = FLAG_OF[a], fb = FLAG_OF[b]; const d = Math.round(size * 0.72); const w = Math.round(size * 1.14);
    if (!fa || !fb || bad) return badge(a, size, color);
    const st = { position: 'absolute', width: d, height: d, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--card)', background: 'var(--card)' };
    return <div aria-hidden="true" style={{ width: w, height: size, position: 'relative', flex: 'none' }}><img src={'/flags/' + fa + '.svg'} alt="" onError={() => setBad(true)} style={{ ...st, left: 0, top: 0 }} /><img src={'/flags/' + fb + '.svg'} alt="" onError={() => setBad(true)} style={{ ...st, left: w - d, top: size - d }} /></div>;
  }
  if (sym === 'USD') return <img src="/flags/us.svg" alt="" aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />;
  if (!LOGO_COINS.includes(sym) || bad) return badge(sym, size, color);
  return <img src={'/coins/' + sym.toLowerCase() + '.svg'} alt="" aria-hidden="true" onError={() => setBad(true)} style={{ width: size, height: size, borderRadius: '50%', flex: 'none', display: 'block' }} />;
}
