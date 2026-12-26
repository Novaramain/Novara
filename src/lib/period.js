import { useEffect, useState } from 'react';
import { api } from './api';

// The time period shown next to each trader's gain (for example "24 hours"). The admin can change it in Admin > Traders.
export const DEFAULT_PERIOD = '24 hours';
export function usePeriod() {
  const [p, setP] = useState(DEFAULT_PERIOD);
  useEffect(() => { api.getSetting('period', DEFAULT_PERIOD).then((v) => { if (typeof v === 'string' && v.trim()) setP(v.trim()); }).catch(() => {}); }, []);
  return p;
}
