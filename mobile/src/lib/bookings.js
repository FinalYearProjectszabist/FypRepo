// Module 5 — Booking and Queue display helpers. Times from the backend are Pakistan local time without a
// zone ("2026-10-16T17:00:00"), so they are formatted as text, never through Date (the phone may be in
// another time zone).
import { Alert, Platform } from 'react-native';
import { colors } from './theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10-16T17:30:00" → "17:30" */
export const timeOf = (dt) => (dt ? String(dt).slice(11, 16) : '');

/** "2026-10-16" or a datetime → "Fri 16 Oct" */
export function dayOf(d) {
  if (!d) return '';
  const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return `${DAYS[wd]} ${day} ${MONTHS[m - 1]}`;
}

/** "Fri 16 Oct · 17:00–17:30" */
export const slotLabel = (start, end) => `${dayOf(start)} · ${timeOf(start)}–${timeOf(end)}`;

export const BOOKING_STATUS = {
  CONFIRMED: { label: 'Confirmed', icon: 'calendar', color: colors.brand, bg: colors.brandSoft },
  CHARGING: { label: 'Charging', icon: 'flash', color: colors.successText, bg: colors.successSoft },
  COMPLETED: { label: 'Completed', icon: 'checkmark-done', color: colors.muted, bg: colors.slateSoft },
  CANCELLED: { label: 'Cancelled', icon: 'close-circle', color: colors.redLight, bg: colors.redSoft },
  NO_SHOW: { label: 'No-show', icon: 'time', color: colors.amberLight, bg: colors.amberSoft },
};

/** Real Time Availability states. */
export const LIVE_STATE = {
  FREE: { label: 'Free now', color: colors.successText, dot: colors.success },
  RESERVED_SOON: { label: 'Booked soon', color: colors.amberLight, dot: colors.amber },
  RESERVED: { label: 'Booked now', color: colors.amberLight, dot: colors.amber },
  IN_USE: { label: 'In use', color: colors.amberLight, dot: colors.amber },
  OVERSTAY: { label: 'Overstaying', color: colors.redLight, dot: colors.red },
  HELD_FOR_QUEUE: { label: 'Held for queue', color: colors.brand, dot: colors.brand },
  OUT_OF_SERVICE: { label: 'Out of service', color: colors.redLight, dot: colors.red },
};

export const NOTIFICATION_ICON = {
  BOOKING_CONFIRMED: ['checkmark-circle', colors.successText],
  BOOKING_REMINDER: ['alarm', colors.brand],
  BOOKING_RESCHEDULED: ['swap-horizontal', colors.brand],
  BOOKING_CANCELLED: ['close-circle', colors.redLight],
  NO_SHOW: ['time', colors.amberLight],
  OVERSTAY_WARNING: ['warning', colors.amberLight],
  OVERSTAY_ALERT: ['alert-circle', colors.redLight],
  CHARGER_DELAYED: ['hourglass', colors.amberLight],
  QUEUE_TURN: ['notifications', colors.successText],
  QUEUE_EXPIRED: ['timer-outline', colors.muted],
  HOST_VERIFIED: ['shield-checkmark', colors.successText],
  HOST_REJECTED: ['close-circle', colors.redLight],
  HOST_NEW_BOOKING: ['calendar', colors.brand],
  NEW_REVIEW: ['star', '#f59e0b'],
};

/** Yes/No dialog that works on phones and on the web build. */
export function confirm(title, message, yes = 'Yes') {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'No', style: 'cancel', onPress: () => resolve(false) },
      { text: yes, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

/** "now" as "YYYY-MM-DDTHH:mm" in Pakistan time, for a queue claim ("book it now"). */
export function nowInPakistan() {
  const pk = new Date(Date.now() + 5 * 3600 * 1000); // PKT = UTC+5, no DST
  return pk.toISOString().slice(0, 16);
}
