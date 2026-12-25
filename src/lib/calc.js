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
