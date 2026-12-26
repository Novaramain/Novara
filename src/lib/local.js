// Demo backend: everything is saved in this browser only (localStorage). Used when Supabase is not set up yet.
import { SEED_TRADERS, DEFAULT_PAY } from './assets';
const K = 'novara_db_v1', S = 'novara_session_v1';
const uid = () => 'u' + Math.random().toString(36).slice(2, 10);
function load() {
  try { const d = JSON.parse(localStorage.getItem(K)); if (d) return d; } catch (e) {}
  const d = { users: [{ id: 'admin', email: 'admin@novara.app', username: 'admin', password: 'admin1234', role: 'admin', avatar: '', wallet: '', created_at: new Date().toISOString() }], balances: {}, deposits: [], traders: SEED_TRADERS, copies: [], settings: { pay: DEFAULT_PAY }, log: [], seq: 1 };
  save(d); return d;
}
const save = (d) => { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} };
const pub = (u) => (u ? { id: u.id, email: u.email, username: u.username, role: u.role, avatar: u.avatar, wallet: u.wallet, created_at: u.created_at } : null);
const now = () => new Date().toISOString();
const need = (c, m) => { if (!c) throw new Error(m); };

export const local = {
  mode: 'demo',
  async ping() { return true; },
  async me() { const id = localStorage.getItem(S); const u = load().users.find((x) => x.id === id); return pub(u); },
  async signUp({ email, username, password }) {
    const d = load(); email = email.trim().toLowerCase();
    need(!d.users.find((u) => u.email === email), 'That email already has an account. Try logging in.');
    need(!d.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase()), 'That username is taken.');
    const u = { id: uid(), email, username: username.trim(), password, role: 'user', avatar: '', wallet: '', created_at: now() };
    d.users.push(u); save(d); localStorage.setItem(S, u.id); return pub(u);
  },
  async signIn({ email, password }) {
    const u = load().users.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
    need(u, 'Wrong email or password.'); localStorage.setItem(S, u.id); return pub(u);
  },
  async signOut() { localStorage.removeItem(S); },
  async changePassword(pw) { const d = load(); const id = localStorage.getItem(S); const u = d.users.find((x) => x.id === id); need(u, 'Not signed in.'); u.password = pw; save(d); },
  async updateProfile(patch) { const d = load(); const id = localStorage.getItem(S); const u = d.users.find((x) => x.id === id); need(u, 'Not signed in.'); Object.assign(u, patch); save(d); return pub(u); },
  async getBalances(userId) { return { ...(load().balances[userId] || {}) }; },
  async getDeposits(userId) { const d = load(); return d.deposits.filter((x) => !userId || x.user_id === userId).map((x) => ({ ...x, username: (d.users.find((u) => u.id === x.user_id) || {}).username })).reverse(); },
  async createDeposit({ asset, qty, method, dest }) { const d = load(); const id = localStorage.getItem(S); d.deposits.push({ id: d.seq++, user_id: id, asset, qty: Number(qty), method, dest, status: 'pending', created_at: now() }); save(d); },
  async verifyDeposit(depId) { const d = load(); const x = d.deposits.find((y) => y.id === depId); need(x && x.status === 'pending', 'Already handled.'); x.status = 'verified'; const b = (d.balances[x.user_id] = d.balances[x.user_id] || {}); b[x.asset] = (b[x.asset] || 0) + Number(x.qty); d.log.unshift({ text: `Verified ${x.qty} ${x.asset} deposit`, created_at: now() }); save(d); },
  async rejectDeposit(depId) { const d = load(); const x = d.deposits.find((y) => y.id === depId); need(x && x.status === 'pending', 'Already handled.'); x.status = 'rejected'; d.log.unshift({ text: 'Rejected a deposit', created_at: now() }); save(d); },
  async creditUser(userId, asset, qty) { const d = load(); const b = (d.balances[userId] = d.balances[userId] || {}); b[asset] = Math.max(0, (b[asset] || 0) + Number(qty)); const u = d.users.find((y) => y.id === userId); d.log.unshift({ text: `Credited ${qty} ${asset} to ${u ? u.username : userId}`, created_at: now() }); save(d); },
  async listUsers() { const d = load(); return d.users.map((u) => ({ ...pub(u), balances: d.balances[u.id] || {} })); },
  async getTraders() { return load().traders; },
  async saveTrader(t) { const d = load(); const i = d.traders.findIndex((x) => x.id === t.id); if (i >= 0) d.traders[i] = t; else d.traders.push(t); save(d); },
  async getSetting(key, dflt) { const v = load().settings[key]; return v === undefined ? dflt : v; },
  async setSetting(key, val) { const d = load(); d.settings[key] = val; save(d); },
  async getCopies(userId) { return load().copies.filter((c) => c.user_id === userId && c.active); },
  async createCopy({ trader_id, amount, stop_pct }) { const d = load(); const id = localStorage.getItem(S); d.copies.push({ id: d.seq++, user_id: id, trader_id, amount: Number(amount), stop_pct, active: true, created_at: now() }); save(d); },
  async stopCopy(id) { const d = load(); const c = d.copies.find((x) => x.id === id); if (c) c.active = false; save(d); },
  async updateCopy(id, { amount, stop_pct }) { const d = load(); const c = d.copies.find((x) => x.id === id); need(c, 'Copy not found'); c.amount = Number(amount); c.stop_pct = Number(stop_pct); save(d); },
  async swapCoins({ from, to, fromQty, toQty }) {
    const d = load(); const id = localStorage.getItem(S); const b = (d.balances[id] = d.balances[id] || {});
    fromQty = Number(fromQty); toQty = Number(toQty);
    need(from !== to, 'Pick two different coins'); need(fromQty > 0 && toQty > 0, 'Enter an amount'); need((b[from] || 0) >= fromQty, 'Not enough ' + from + ' in your balance');
    b[from] = (b[from] || 0) - fromQty; b[to] = (b[to] || 0) + toQty;
    (d.swaps = d.swaps || []).push({ id: d.seq++, user_id: id, from_coin: from, from_qty: fromQty, to_coin: to, to_qty: toQty, created_at: now() }); save(d);
  },
  async getSwaps(userId) { const d = load(); return (d.swaps || []).filter((x) => !userId || x.user_id === userId).map((x) => ({ ...x, username: (d.users.find((u) => u.id === x.user_id) || {}).username })).reverse(); },
  async requestWithdrawal({ asset, qty, address, network }) {
    const d = load(); const id = localStorage.getItem(S); const b = (d.balances[id] = d.balances[id] || {}); qty = Number(qty);
    need(qty > 0, 'Enter an amount'); need(address && address.trim().length >= 10, 'Enter the wallet address to send to'); need((b[asset] || 0) >= qty, 'Not enough ' + asset + ' in your balance');
    b[asset] -= qty; (d.withdrawals = d.withdrawals || []).push({ id: d.seq++, user_id: id, asset, qty, address: address.trim(), network: network || '', status: 'pending', created_at: now() }); save(d);
  },
  async getWithdrawals(userId) { const d = load(); return (d.withdrawals || []).filter((x) => !userId || x.user_id === userId).map((x) => ({ ...x, username: (d.users.find((u) => u.id === x.user_id) || {}).username })).reverse(); },
  async approveWithdrawal(wid) { const d = load(); const w = (d.withdrawals || []).find((x) => x.id === wid); need(w && w.status === 'pending', 'Already handled.'); w.status = 'paid'; d.log.unshift({ text: `Withdrawal sent: ${w.qty} ${w.asset}`, created_at: now() }); save(d); },
  async rejectWithdrawal(wid) { const d = load(); const w = (d.withdrawals || []).find((x) => x.id === wid); need(w && w.status === 'pending', 'Already handled.'); w.status = 'rejected'; const b = (d.balances[w.user_id] = d.balances[w.user_id] || {}); b[w.asset] = (b[w.asset] || 0) + w.qty; d.log.unshift({ text: `Withdrawal rejected and refunded: ${w.qty} ${w.asset}`, created_at: now() }); save(d); },
  async addProfit(copyId, amount, note) {
    const d = load(); const c = d.copies.find((x) => x.id === copyId); need(c, 'Trade not found'); amount = Number(amount); need(amount > 0, 'Enter a profit amount above zero');
    (d.profits = d.profits || []).push({ id: d.seq++, user_id: c.user_id, copy_id: c.id, trader_id: c.trader_id, amount, note: note || '', seen: false, created_at: now() });
    const b = (d.balances[c.user_id] = d.balances[c.user_id] || {}); b.USDT = (b.USDT || 0) + amount;
    const u = d.users.find((y) => y.id === c.user_id); d.log.unshift({ text: `Added $${amount} profit to ${u ? u.username : '?'} (copy #${c.id})`, created_at: now() }); save(d);
  },
  async getProfits(userId) { return (load().profits || []).filter((x) => x.user_id === userId).reverse(); },
  async markProfitsSeen() { const d = load(); const id = localStorage.getItem(S); (d.profits || []).forEach((x) => { if (x.user_id === id) x.seen = true; }); save(d); },
  async getLog() { return load().log.slice(0, 100); },
  async addLog(text) { const d = load(); d.log.unshift({ text, created_at: now() }); save(d); },
};
