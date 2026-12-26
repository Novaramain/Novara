import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from '../config';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message || 'Something went wrong.'); return data; };

export const supa = {
  mode: 'live',
  async ping() { const { error } = await sb.from('settings').select('key').limit(1); if (error) throw error; return true; },
  async me() {
    const { data: s } = await sb.auth.getSession(); const user = s && s.session && s.session.user; if (!user) return null;
    const { data } = await sb.from('profiles').select('id,email,username,role,avatar,wallet,created_at').eq('id', user.id).maybeSingle();
    return data || { id: user.id, email: user.email, username: (user.user_metadata && user.user_metadata.username) || user.email.split('@')[0], role: 'user', avatar: '', wallet: '' };
  },
  async signUp({ email, username, password }) {
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { username: username.trim() } } });
    if (error) throw new Error(error.message);
    if (!data.session) throw new Error('Account created, but email confirmation is still switched on in Supabase. Turn it off (Authentication > Sign In / Providers > Email > Confirm email) and log in.');
    return this.me();
  },
  async signIn({ email, password }) { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password }); if (error) throw new Error('Wrong email or password.'); return this.me(); },
  async signOut() { await sb.auth.signOut(); },
  async changePassword(pw) { const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw new Error(error.message); },
  async updateProfile(patch) { const { data: s } = await sb.auth.getSession(); ok(await sb.from('profiles').update(patch).eq('id', s.session.user.id)); return this.me(); },
  async getBalances(userId) { const rows = ok(await sb.from('balances').select('asset,qty').eq('user_id', userId)) || []; const o = {}; rows.forEach((r) => (o[r.asset] = Number(r.qty))); return o; },
  async getDeposits(userId) {
    let q = sb.from('deposits').select('id,user_id,asset,qty,method,dest,status,created_at,profiles(username)').order('created_at', { ascending: false }).limit(200);
    if (userId) q = q.eq('user_id', userId);
    return (ok(await q) || []).map((x) => ({ ...x, qty: Number(x.qty), username: x.profiles && x.profiles.username }));
  },
  async createDeposit({ asset, qty, method, dest }) { const { data: s } = await sb.auth.getSession(); ok(await sb.from('deposits').insert({ user_id: s.session.user.id, asset, qty: Number(qty), method, dest, status: 'pending' })); },
  async verifyDeposit(id) { ok(await sb.rpc('verify_deposit', { dep_id: id })); },
  async rejectDeposit(id) { ok(await sb.rpc('reject_deposit', { dep_id: id })); },
  async creditUser(userId, asset, qty) { ok(await sb.rpc('admin_credit', { uid: userId, coin: asset, amount: Number(qty) })); },
  async listUsers() {
    const profiles = ok(await sb.from('profiles').select('id,email,username,role,avatar,wallet,created_at').order('created_at', { ascending: false })) || [];
    const bals = ok(await sb.from('balances').select('user_id,asset,qty')) || [];
    return profiles.map((p) => { const b = {}; bals.filter((x) => x.user_id === p.id).forEach((x) => (b[x.asset] = Number(x.qty))); return { ...p, balances: b }; });
  },
  async getTraders() { return (ok(await sb.from('traders').select('*').order('copiers', { ascending: false })) || []).map((t) => ({ ...t, gain: Number(t.gain), trades: t.trades || [] })); },
  async saveTrader(t) { ok(await sb.from('traders').upsert(t)); },
  async getSetting(key, dflt) { const { data } = await sb.from('settings').select('value').eq('key', key).maybeSingle(); return data ? data.value : dflt; },
  async setSetting(key, val) { ok(await sb.from('settings').upsert({ key, value: val })); },
  async getCopies(userId) { return (ok(await sb.from('copies').select('*').eq('user_id', userId).eq('active', true)) || []).map((c) => ({ ...c, amount: Number(c.amount) })); },
  async createCopy({ trader_id, amount, stop_pct }) { const { data: s } = await sb.auth.getSession(); ok(await sb.from('copies').insert({ user_id: s.session.user.id, trader_id, amount: Number(amount), stop_pct })); },
  async stopCopy(id) { ok(await sb.from('copies').update({ active: false }).eq('id', id)); },
  async updateCopy(id, { amount, stop_pct }) { ok(await sb.from('copies').update({ amount: Number(amount), stop_pct: Number(stop_pct) }).eq('id', id)); },
  async swapCoins({ from, to, fromQty, toQty }) { ok(await sb.rpc('swap_coins', { from_coin: from, to_coin: to, from_qty: Number(fromQty), to_qty: Number(toQty) })); },
  async getSwaps(userId) {
    let q = sb.from('swaps').select('id,user_id,from_coin,from_qty,to_coin,to_qty,created_at,profiles(username)').order('created_at', { ascending: false }).limit(100);
    if (userId) q = q.eq('user_id', userId);
    return (ok(await q) || []).map((x) => ({ ...x, from_qty: Number(x.from_qty), to_qty: Number(x.to_qty), username: x.profiles && x.profiles.username }));
  },
  async requestWithdrawal({ asset, qty, address, network }) { ok(await sb.rpc('request_withdrawal', { coin: asset, amount: Number(qty), addr: address, net: network || '' })); },
  async getWithdrawals(userId) {
    let q = sb.from('withdrawals').select('id,user_id,asset,qty,address,network,status,created_at,profiles(username)').order('created_at', { ascending: false }).limit(200);
    if (userId) q = q.eq('user_id', userId);
    return (ok(await q) || []).map((x) => ({ ...x, qty: Number(x.qty), username: x.profiles && x.profiles.username }));
  },
  async approveWithdrawal(id) { ok(await sb.rpc('approve_withdrawal', { wid: id })); },
  async rejectWithdrawal(id) { ok(await sb.rpc('reject_withdrawal', { wid: id })); },
  async addProfit(copyId, amount, note) { ok(await sb.rpc('admin_add_profit', { cid: copyId, amt: Number(amount), memo: note || '' })); },
  async getProfits(userId) { return (ok(await sb.from('copy_profits').select('id,user_id,copy_id,trader_id,amount,note,seen,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(200)) || []).map((x) => ({ ...x, amount: Number(x.amount) })); },
  async markProfitsSeen() { ok(await sb.rpc('mark_profits_seen')); },
  async getLog() { return ok(await sb.from('admin_log').select('text,created_at').order('created_at', { ascending: false }).limit(100)) || []; },
  async addLog(text) { await sb.from('admin_log').insert({ text }); },
};
