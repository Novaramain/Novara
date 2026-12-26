// Profit/loss of one trade against today's price. Sell trades profit when price falls.
export function tradePnl(trade, prices) {
  const p = prices[trade.pair]; if (!p || !trade.entry) return { now: 0, pct: 0 };
  const raw = ((p.price - trade.entry) / trade.entry) * 100;
  return { now: p.price, pct: trade.side === 'Sell' ? -raw : raw };
}
export function traderPnl(trader, prices) {
  const trades = trader.trades || []; const tot = trades.reduce((a, t) => a + Number(t.size || 0), 0) || 1;
  return trades.reduce((a, t) => a + (tradePnl(t, prices).pct * Number(t.size || 0)) / tot, 0);
}
export function totalUsd(balances, prices) {
  return Object.keys(balances).reduce((a, k) => a + (balances[k] || 0) * ((prices[k] && prices[k].price) || (k === 'USD' ? 1 : 0)), 0);
}

// Everything about each copy the user has running: trade lines, market P/L and profit the admin added.
export function buildCopies(copies, traders, profits, prices) {
  return copies.map((c) => {
    const t = traders.find((x) => x.id === c.trader_id); const pct = t ? traderPnl(t, prices) : 0;
    const sizeSum = t ? (t.trades || []).reduce((a, x) => a + Number(x.size || 0), 0) || 1 : 1;
    const lines = t ? (t.trades || []).map((x) => { const r = tradePnl(x, prices); const alloc = (c.amount * Number(x.size || 0)) / sizeSum; return { ...x, now: r.now, pct: r.pct, alloc, usd: (alloc * r.pct) / 100 }; }) : [];
    const added = profits.filter((x) => x.copy_id === c.id).reduce((a, x) => a + x.amount, 0);
    return { ...c, t, pct, pnl: (c.amount * pct) / 100, lines, added };
  }).filter((c) => c.t);
}
