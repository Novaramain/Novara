import { useEffect, useState } from 'react';
import { api } from './api';

// Admin sets these in Admin > Payments. min 0 = no minimum, empty max = no maximum.
export const DEFAULT_LIMITS = { dep_min: 50, dep_max: '', copy_min: 50, copy_max: '' };
const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
export const normLimits = (l) => ({ ...DEFAULT_LIMITS, ...(l || {}) });
export function useLimits() {
  const [l, setL] = useState(DEFAULT_LIMITS);
  useEffect(() => { api.getSetting('limits', DEFAULT_LIMITS).then((x) => setL(normLimits(x))).catch(() => {}); }, []);
  return l;
}
// Returns '' when the amount is fine, otherwise a plain sentence saying what is wrong.
export function checkRange(n, min, max, what) {
  const lo = num(min), hi = num(max);
  if (!(n > 0)) return 'Enter the amount.';
  if (lo != null && lo > 0 && n < lo) return 'The smallest ' + what + ' is $' + lo.toLocaleString('en-US') + '.';
  if (hi != null && hi > 0 && n > hi) return 'The biggest ' + what + ' is $' + hi.toLocaleString('en-US') + '.';
  return '';
}
export const rangeText = (min, max) => {
  const lo = num(min), hi = num(max); const a = lo != null && lo > 0, b = hi != null && hi > 0;
  return a && b ? 'Between $' + lo.toLocaleString('en-US') + ' and $' + hi.toLocaleString('en-US') : a ? 'At least $' + lo.toLocaleString('en-US') : b ? 'Up to $' + hi.toLocaleString('en-US') : '';
};
