// Labels, colours and helpers for Station Discovery (Module 2) and Compatibility (Module 3).
// Mirrors frontend/src/utils/stations.js, with colours instead of Tailwind classes.
import { colors } from './theme';

export const CATEGORIES = [
  { value: null, label: 'All', icon: 'apps' },
  { value: 'PUBLIC', label: 'Public', icon: 'flash' },
  { value: 'BUSINESS', label: 'Business', icon: 'storefront' },
  { value: 'HOME', label: 'Home', icon: 'home' },
];
export const CATEGORY_LABEL = { PUBLIC: 'Public', BUSINESS: 'Business', HOME: 'Home charger' };

export const CONNECTORS = [
  { value: 'CCS2', label: 'CCS2', hint: 'DC fast' },
  { value: 'CHADEMO', label: 'CHAdeMO', hint: 'DC fast' },
  { value: 'TYPE2', label: 'Type 2', hint: 'AC' },
];
export const CONNECTOR_LABEL = { CCS2: 'CCS2', CHADEMO: 'CHAdeMO', TYPE2: 'Type 2' };

export const FACILITIES = [
  { value: 'WIFI', label: 'Wi-Fi' },
  { value: 'CAFE', label: 'Café' },
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'RESTROOM', label: 'Restroom' },
  { value: 'PARKING', label: 'Parking' },
  { value: 'WAITING_LOUNGE', label: 'Lounge' },
  { value: 'SHOPPING', label: 'Shopping' },
  { value: 'PRAYER_AREA', label: 'Prayer area' },
  { value: 'CCTV', label: 'CCTV' },
  { value: 'WHEELCHAIR_ACCESS', label: 'Wheelchair' },
];
export const FACILITY_LABEL = Object.fromEntries(FACILITIES.map((f) => [f.value, f.label]));

export const STATUSES = [
  { value: 'OPERATIONAL', label: 'Operational' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OFFLINE', label: 'Offline' },
];

export const SORTS = [
  { value: 'DISTANCE', label: 'Nearest' },
  { value: 'PRICE', label: 'Cheapest' },
  { value: 'RATING', label: 'Top rated' },
  { value: 'POWER', label: 'Fastest' },
  { value: 'AVAILABILITY', label: 'Most available' },
];

/** Search areas: GPS, a city centre, or the whole country (no radius). */
export const AREAS = [
  { value: 'near', label: 'Near me' },
  { value: 'Islamabad', label: 'Islamabad', lat: 33.6938, lng: 73.0652 },
  { value: 'Rawalpindi', label: 'Rawalpindi', lat: 33.5973, lng: 73.0479 },
  { value: 'Lahore', label: 'Lahore', lat: 31.5204, lng: 74.3587 },
  { value: 'Karachi', label: 'Karachi', lat: 24.8607, lng: 67.0011 },
  { value: 'all', label: 'All Pakistan' },
];
export const PAKISTAN_REGION = { latitude: 30.3753, longitude: 69.3451, latitudeDelta: 12, longitudeDelta: 12 };

export const AVAILABILITY = {
  AVAILABLE: { label: 'Available', color: colors.success, bg: colors.successSoft, text: colors.successText },
  BUSY: { label: 'All busy', color: colors.amber, bg: colors.amberSoft, text: colors.amberLight },
  CLOSED: { label: 'Closed now', color: colors.faint, bg: colors.slateSoft, text: colors.muted },
  UNAVAILABLE: { label: 'Unavailable', color: colors.red, bg: colors.redSoft, text: colors.redLight },
};

export const CHARGER_STATUS = {
  AVAILABLE: { label: 'Available', color: colors.successText },
  OCCUPIED: { label: 'In use', color: colors.amberLight },
  OUT_OF_SERVICE: { label: 'Out of service', color: colors.redLight },
};

export const COMPATIBILITY = {
  COMPATIBLE: { label: 'Fits your car', icon: 'checkmark-circle', color: colors.successText, bg: colors.successSoft },
  PARTIAL: { label: 'Some chargers fit', icon: 'alert-circle', color: colors.amberLight, bg: colors.amberSoft },
  INCOMPATIBLE: { label: "Doesn't fit your car", icon: 'close-circle', color: colors.redLight, bg: colors.redSoft },
};

export const VERDICT = {
  OK: { label: 'Good to book', icon: 'checkmark-circle', color: colors.successText, bg: colors.successSoft },
  WARNING: { label: 'You can book — please check these', icon: 'warning', color: colors.amberLight, bg: colors.amberSoft },
  BLOCKED: { label: "This charger can't be booked", icon: 'close-circle', color: colors.redLight, bg: colors.redSoft },
};

export const SEVERITY = {
  INFO: { color: colors.sky },
  WARNING: { color: colors.amber },
  BLOCKER: { color: colors.red },
};

const fmtTime = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (h === 23 && m === 59) return '12:00 AM';
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ampm}`;
};

export function hoursLabel(s) {
  if (s.open24Hours) return 'Open 24 hours';
  if (!s.opensAt || !s.closesAt) return 'Hours not listed';
  return `${fmtTime(s.opensAt)} – ${fmtTime(s.closesAt)}`;
}

export function distanceLabel(km) {
  if (km === null || km === undefined) return null;
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function directionsUrl(s) {
  return `https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`;
}

export const formatPkr = (v) => `Rs ${Math.round(Number(v)).toLocaleString('en-US')}`;

export const PRICING_MODEL = {
  PER_KWH: { label: 'Per kWh', icon: 'flash-outline' },
  PER_MINUTE: { label: 'Per minute', icon: 'time-outline' },
  FIXED: { label: 'Fixed price', icon: 'pricetag-outline' },
};

/** "18:00:00" → "18:00" */
export const hhmm = (t) => (t ? String(t).slice(0, 5) : '');

/** 75 → "1 h 15 min" */
export function durationLabel(minutes) {
  const m = Math.round(Number(minutes) || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}
