import { local } from './local';
import { supa } from './supa';

// Tries Supabase first. If the tables are not set up yet (or Supabase can't be reached) it falls back to the
// browser-only demo backend so the site still works, and tells you with a banner.
let impl = supa;
export const api = new Proxy({}, { get: (_, k) => (k === 'mode' ? impl.mode : (...a) => impl[k](...a)) });
export async function connectBackend() {
  const limit = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timed out')), ms))]);
  try { await limit(supa.ping(), 5000); impl = supa; } catch (e) { console.warn('Supabase not ready, using demo mode:', e && e.message); impl = local; }
  return impl.mode;
}
