// Public Supabase details (safe to be in the website). Never put a "secret" or "service_role" key here.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://xmzvwjcbipilloyiewgc.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_y0re4D_X8qFHa66pxgwvvQ_5kH9w3UJ';

// Christmas decorations switch themselves off after this date. Change it (YYYY-MM-DD) to keep them longer, or set it to '' to turn them off now.
export const FESTIVE_UNTIL = '2027-01-06';
