export const COINS = [
  { sym: 'BTC', name: 'Bitcoin', id: 'bitcoin', color: '#F7B955', base: 66900, chg: 1.8 },
  { sym: 'ETH', name: 'Ethereum', id: 'ethereum', color: '#B9C6F5', base: 3195, chg: 0.9 },
  { sym: 'USDT', name: 'Tether', id: 'tether', color: '#7EE0B5', base: 1, chg: 0 },
  { sym: 'USDC', name: 'USD Coin', id: 'usd-coin', color: '#9EC9F5', base: 1, chg: 0 },
  { sym: 'BNB', name: 'BNB', id: 'binancecoin', color: '#F5D86B', base: 598, chg: 0.4 },
  { sym: 'SOL', name: 'Solana', id: 'solana', color: '#C4A8F5', base: 107.8, chg: 3.4 },
  { sym: 'XRP', name: 'XRP', id: 'ripple', color: '#A9C4B6', base: 0.62, chg: -0.7 },
  { sym: 'DOGE', name: 'Dogecoin', id: 'dogecoin', color: '#F5C26B', base: 0.158, chg: 2.1 },
  { sym: 'ADA', name: 'Cardano', id: 'cardano', color: '#9BC4F5', base: 0.45, chg: 1.2 },
  { sym: 'AVAX', name: 'Avalanche', id: 'avalanche-2', color: '#F5A3A3', base: 36.4, chg: -1.1 },
  { sym: 'TON', name: 'Toncoin', id: 'the-open-network', color: '#8EC8F5', base: 5.9, chg: 0.6 },
  { sym: 'LINK', name: 'Chainlink', id: 'chainlink', color: '#A3B4F5', base: 14.2, chg: 2.2 },
  { sym: 'SHIB', name: 'Shiba Inu', id: 'shiba-inu', color: '#F5B27A', base: 0.0000185, chg: 3.1 },
  { sym: 'PEPE', name: 'Pepe', id: 'pepe', color: '#9BEBC4', base: 0.0000121, chg: 4.4 },
  { sym: 'BONK', name: 'Bonk', id: 'bonk', color: '#F5D0A3', base: 0.000024, chg: -5.2 },
];
export const FOREX = [
  { sym: 'EUR/USD', name: 'Euro / US Dollar', base: 1.0907, chg: -0.2, calc: (r) => 1 / r.EUR },
  { sym: 'GBP/USD', name: 'British Pound / US Dollar', base: 1.2734, chg: 0.3, calc: (r) => 1 / r.GBP },
  { sym: 'USD/JPY', name: 'US Dollar / Japanese Yen', base: 151.2, chg: 0.1, calc: (r) => r.JPY },
  { sym: 'AUD/USD', name: 'Australian Dollar / US Dollar', base: 0.6521, chg: -0.4, calc: (r) => 1 / r.AUD },
  { sym: 'USD/CAD', name: 'US Dollar / Canadian Dollar', base: 1.364, chg: 0.1, calc: (r) => r.CAD },
  { sym: 'USD/CHF', name: 'US Dollar / Swiss Franc', base: 0.887, chg: -0.1, calc: (r) => r.CHF },
];
export const ALL_MARKETS = [...COINS.map((c) => ({ ...c, kind: 'crypto' })), ...FOREX.map((f) => ({ ...f, kind: 'forex', color: '#BFE8D2' }))];
export const LOGO_COINS = ['BTC', 'ETH', 'USDT', 'USDC', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'SHIB', 'PEPE'];
export const FLAG_OF = { EUR: 'eu', USD: 'us', GBP: 'gb', JPY: 'jp', AUD: 'au', CAD: 'ca', CHF: 'ch' };
export const DEPOSIT_COINS = ['BTC', 'ETH', 'USDT', 'USDC', 'SOL', 'BNB', 'XRP', 'DOGE'];
export const coinMeta = (sym) => COINS.find((c) => c.sym === sym) || (sym === 'USD' ? { sym: 'USD', name: 'US Dollar', color: '#B5CBBE', base: 1 } : { sym, name: sym, color: '#B5CBBE', base: 0 });

export const DEFAULT_PAY = {
  coins: {
    BTC: { on: true, net: 'Bitcoin network', addr: '' },
    ETH: { on: true, net: 'Ethereum (ERC-20)', addr: '' },
    USDT: { on: true, net: 'USDT on TRON (TRC-20)', addr: '' },
    USDC: { on: true, net: 'USDC on Ethereum (ERC-20)', addr: '' },
    SOL: { on: true, net: 'Solana network', addr: '' },
    BNB: { on: true, net: 'BNB Smart Chain (BEP-20)', addr: '' },
    XRP: { on: true, net: 'XRP Ledger', addr: '' },
    DOGE: { on: true, net: 'Dogecoin network', addr: '' },
  },
  methods: {
    bank: { on: false, name: 'Bank transfer', desc: 'Wire from your bank account', note: '' },
    card: { on: false, name: 'Debit or credit card', desc: 'Pay instantly by card', note: '' },
    paypal: { on: false, name: 'PayPal', desc: 'Pay from your PayPal balance', note: '' },
    apple: { on: false, name: 'Apple Pay and Google Pay', desc: 'One-tap payment on your phone', note: '' },
    momo: { on: false, name: 'Mobile money', desc: 'Pay from your mobile wallet', note: '' },
    binance: { on: false, name: 'Binance Pay', desc: 'Pay with your Binance account', note: '' },
  },
};

export const SEED_TRADERS = [
  { id: 'mr', name: 'Maya Reyes', handle: '@maya_swings', market: 'Crypto', gain: 38.4, risk: 4, copiers: 2184, photo: '/faces/mr.jpg', bio: 'Swing trader. Mostly majors, a little forex. Lisbon.', trades: [{ pair: 'SOL', side: 'Buy', entry: 96.4, size: 25 }, { pair: 'BTC', side: 'Buy', entry: 64200, size: 35 }, { pair: 'EUR/USD', side: 'Sell', entry: 1.0842, size: 15 }, { pair: 'ETH', side: 'Buy', entry: 3120, size: 20 }] },
  { id: 'dk', name: 'Daniel Kovac', handle: '@dk_pips', market: 'Forex', gain: 21.7, risk: 3, copiers: 1602, photo: '/faces/dk.jpg', bio: 'Currency pairs only. Slow and steady. Prague.', trades: [{ pair: 'GBP/USD', side: 'Buy', entry: 1.262, size: 40 }, { pair: 'USD/JPY', side: 'Sell', entry: 152.4, size: 30 }] },
  { id: 'ao', name: 'Amara Osei', handle: '@amara_moon', market: 'Meme coins', gain: 112.9, risk: 9, copiers: 940, photo: '/faces/ao.jpg', bio: 'Early in, early out. High risk, high swings. Accra.', trades: [{ pair: 'BONK', side: 'Buy', entry: 0.0000215, size: 30 }, { pair: 'PEPE', side: 'Buy', entry: 0.0000109, size: 30 }, { pair: 'SHIB', side: 'Buy', entry: 0.0000172, size: 20 }] },
  { id: 'lb', name: 'Liam Brooks', handle: '@liam_hodl', market: 'Crypto', gain: 16.2, risk: 2, copiers: 3310, photo: '/faces/lb.jpg', bio: 'Long-term holder. Bitcoin and Ethereum, nothing flashy. Toronto.', trades: [{ pair: 'BTC', side: 'Buy', entry: 61800, size: 60 }, { pair: 'ETH', side: 'Buy', entry: 2980, size: 30 }] },
  { id: 'sl', name: 'Sofia Lindqvist', handle: '@sofia_fx', market: 'Forex', gain: -4.8, risk: 6, copiers: 412, photo: '/faces/sl.jpg', bio: 'Macro trader. Rough quarter, still learning. Stockholm.', trades: [{ pair: 'AUD/USD', side: 'Buy', entry: 0.6585, size: 35 }, { pair: 'EUR/USD', side: 'Buy', entry: 1.0935, size: 35 }] },
  { id: 'kw', name: 'Kenji Watanabe', handle: '@kenji_degen', market: 'Meme coins', gain: 57.3, risk: 8, copiers: 1255, photo: '/faces/kw.jpg', bio: 'Momentum and meme coins. Fast hands. Osaka.', trades: [{ pair: 'DOGE', side: 'Buy', entry: 0.147, size: 40 }, { pair: 'SHIB', side: 'Buy', entry: 0.0000168, size: 25 }] },
];

export const f2 = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fQty = (q) => (q < 1 ? Number(q).toFixed(6).replace(/0+$/, '').replace(/\.$/, '') : Number(q).toLocaleString('en-US', { maximumFractionDigits: 4 }));
export const fPrice = (p) => { const d = p < 0.001 ? 7 : p < 1 ? 4 : 2; return Number(p).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
