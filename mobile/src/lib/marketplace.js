// Module 6 — Charger Marketplace labels and helpers (host listings, pricing set, calendar, verification).
import { colors } from './theme';

export const HOST_TYPES = [
  { value: 'HOME_OWNER', label: 'Home owner', icon: 'home', hint: 'Share the charger at your house' },
  { value: 'BUSINESS', label: 'Business partner', icon: 'storefront', hint: 'Café, hotel, gym, mall, office…' },
];
export const HOST_TYPE_LABEL = { HOME_OWNER: 'Home owner', BUSINESS: 'Business partner' };

export const BUSINESS_TYPES = [
  { value: 'CAFE', label: 'Café' },
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'HOTEL', label: 'Hotel' },
  { value: 'GYM', label: 'Gym' },
  { value: 'MALL', label: 'Mall' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'FUEL_STATION', label: 'Fuel station' },
  { value: 'OTHER', label: 'Other' },
];
export const BUSINESS_TYPE_LABEL = Object.fromEntries(BUSINESS_TYPES.map((b) => [b.value, b.label]));

export const VERIFICATION = {
  PENDING: { label: 'Pending review', icon: 'hourglass-outline', color: colors.amberLight, bg: colors.amberSoft },
  VERIFIED: { label: 'Verified', icon: 'shield-checkmark', color: colors.successText, bg: colors.successSoft },
  REJECTED: { label: 'Needs changes', icon: 'close-circle', color: colors.redLight, bg: colors.redSoft },
};

/** Pricing Set limits — same as the backend. */
export const PRICE_RULES = {
  PER_KWH: { min: 20, max: 200, unit: 'per kWh', placeholder: '65' },
  PER_MINUTE: { min: 1, max: 50, unit: 'per minute', placeholder: '5' },
  FIXED: { min: 100, max: 5000, unit: 'per session', placeholder: '1200' },
};

/** Per-kWh figure drivers compare by (per minute at ~90 % power; fixed = a 20 kWh session). */
export function perKwhEquivalent(model, price, powerKw) {
  const p = Number(price);
  const kw = Number(powerKw);
  if (!p) return null;
  if (model === 'PER_MINUTE') return kw ? (p * 60) / (kw * 0.9) : null;
  if (model === 'FIXED') return p / 20;
  return p;
}

export const WEEKDAYS = [
  ['MONDAY', 'Mon'], ['TUESDAY', 'Tue'], ['WEDNESDAY', 'Wed'], ['THURSDAY', 'Thu'], ['FRIDAY', 'Fri'],
  ['SATURDAY', 'Sat'], ['SUNDAY', 'Sun'],
];

/** "23:59" → "24:00" for display. */
export const showTime = (t) => {
  const s = String(t).slice(0, 5);
  return s === '23:59' ? '24:00' : s;
};

/** "24:00" / "24" / "9" / "9:30" → "HH:mm" (24:00 → 23:59), or null when invalid. */
export function parseTime(text) {
  const m = String(text || '').trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] || 0);
  if (h === 24 && min === 0) return '23:59';
  if (h > 23 || min > 59 || min % 15) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** Ready-made weekly hours for the calendar editor. */
export const HOURS_PRESETS = [
  { label: 'Every day 8–22', make: () => WEEKDAYS.map(([d]) => ({ day: d, opensAt: '08:00', closesAt: '22:00' })) },
  { label: '24 hours', make: () => WEEKDAYS.map(([d]) => ({ day: d, opensAt: '00:00', closesAt: '23:59' })) },
  {
    label: 'Evenings + weekends',
    make: () => WEEKDAYS.map(([d]) => (['SATURDAY', 'SUNDAY'].includes(d)
      ? { day: d, opensAt: '09:00', closesAt: '21:00' } : { day: d, opensAt: '18:00', closesAt: '23:59' })),
  },
  {
    label: 'Business hours',
    make: () => WEEKDAYS.filter(([d]) => d !== 'SUNDAY').map(([d]) => ({ day: d, opensAt: '09:00', closesAt: '18:00' })),
  },
];

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

/** "2026-12" ± n months */
export function shiftMonth(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
