import React, { useState } from 'react';
import { Page } from '../components/Shell';
import MarketsCard from '../components/Markets';
import ChartModal from '../components/ChartModal';
import { usePrices } from '../lib/prices';
import { ALL_MARKETS } from '../lib/assets';

export default function Markets() {
  const { prices, live } = usePrices(); const [tab, setTab] = useState('All'); const [chart, setChart] = useState(null);
  const list = ALL_MARKETS.filter((m) => tab === 'All' || (tab === 'Crypto' && m.kind === 'crypto') || (tab === 'Forex' && m.kind === 'forex'));
  return (
    <Page>
      <h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em', padding: '28px 0 8px' }}>Markets</h1>
      <p className="ink2" style={{ margin: '0 0 20px' }}>Tap any coin or pair to see its chart.</p>
      <MarketsCard list={list} prices={prices} live={live} tab={tab} setTab={setTab} onOpen={(sym) => setChart({ sym })} />
      <div className="muted" style={{ paddingBottom: 40, fontSize: 13 }}>Trading carries risk. You can lose money.</div>
      {chart && <ChartModal sym={chart.sym} onClose={() => setChart(null)} />}
    </Page>
  );
}
