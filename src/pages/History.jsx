import React, { useEffect, useState } from 'react';
import { Page } from '../components/Shell';
import CoinIcon from '../components/Coin';
import { api } from '../lib/api';
import { useApp } from '../App';
import { f2, fQty } from '../lib/assets';

const stamp = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const DEP = { verified: 'Credited', rejected: 'Rejected', pending: 'Waiting' };
const WD = { paid: 'Sent', rejected: 'Refunded', pending: 'Waiting' };

export default function History() {
  const { user } = useApp(); const [rows, setRows] = useState(null); const [tab, setTab] = useState('All');
  useEffect(() => {
    (async () => {
      const [d, w, s, p] = await Promise.all([api.getDeposits(user.id).catch(() => []), api.getWithdrawals(user.id).catch(() => []), api.getSwaps(user.id).catch(() => []), api.getProfits(user.id).catch(() => [])]);
      const all = [
        ...d.map((x) => ({ k: 'Deposits', id: 'd' + x.id, at: x.created_at, coin: x.asset, title: 'Deposit', sub: fQty(x.qty) + ' ' + x.asset, tag: DEP[x.status] || x.status, good: x.status === 'verified', bad: x.status === 'rejected' })),
        ...w.map((x) => ({ k: 'Withdrawals', id: 'w' + x.id, at: x.created_at, coin: x.asset, title: 'Withdrawal', sub: fQty(x.qty) + ' ' + x.asset, tag: WD[x.status] || x.status, good: x.status === 'paid', bad: x.status === 'rejected' })),
        ...s.map((x) => ({ k: 'Swaps', id: 's' + x.id, at: x.created_at, coin: x.to_coin, title: 'Swap', sub: fQty(x.from_qty) + ' ' + x.from_coin + ' → ' + fQty(x.to_qty) + ' ' + x.to_coin, tag: 'Done', good: true })),
        ...p.map((x) => ({ k: 'Profit', id: 'p' + x.id, at: x.created_at, coin: 'USDT', title: 'Profit added', sub: x.note || 'Paid into your USDT balance', tag: '+$' + f2(x.amount), good: true })),
      ].sort((a, b) => new Date(b.at) - new Date(a.at));
      setRows(all);
    })();
  }, [user.id]);
  const shown = (rows || []).filter((r) => tab === 'All' || r.k === tab);
  return (
    <Page>
      <h1 style={{ fontSize: 'clamp(28px,6vw,40px)', letterSpacing: '-.02em', padding: '28px 0 16px' }}>History</h1>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8, paddingBottom: 18 }}>{['All', 'Deposits', 'Withdrawals', 'Swaps', 'Profit'].map((n) => <button key={n} className={'pill' + (tab === n ? ' on' : '')} onClick={() => setTab(n)}>{n}</button>)}</div>
      <div className="card" style={{ padding: '4px 22px', marginBottom: 40 }}>
        {rows === null && <p className="muted" style={{ padding: '18px 0' }}>Loading…</p>}
        {rows && !shown.length && <p className="ink2" style={{ padding: '18px 0', lineHeight: 1.5 }}>Nothing here yet. Your deposits, withdrawals, swaps and added profit will be listed here.</p>}
        {shown.map((r, i) => (
          <div key={r.id} className="row" style={{ padding: '14px 0', borderTop: i ? '1px solid var(--line)' : 0, flexWrap: 'nowrap' }}>
            <CoinIcon sym={r.coin} size={40} />
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600 }}>{r.title}</div><div className="mono muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{r.sub}</div></div>
            <div style={{ textAlign: 'right', flex: 'none' }}><span style={{ fontSize: 13, fontWeight: 600, padding: '6px 12px', borderRadius: 999, background: r.good ? 'var(--tint)' : 'var(--bg)', color: r.good ? 'var(--up)' : r.bad ? 'var(--down)' : 'var(--mute)' }}>{r.tag}</span><div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{stamp(r.at)}</div></div>
          </div>))}
      </div>
    </Page>
  );
}
