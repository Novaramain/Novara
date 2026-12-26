// Small settings kept in this browser, per user: notification choices and saved withdrawal addresses.
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
export const loadPrefs = (id) => ({ big: true, profit: true, money: true, ...get('novara_prefs_' + id, {}) });
export const savePrefs = (id, p) => set('novara_prefs_' + id, p);
export const loadAddrs = (id) => get('novara_addrs_' + id, []);
export const saveAddrs = (id, a) => set('novara_addrs_' + id, a);
