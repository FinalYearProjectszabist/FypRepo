import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import RateBooking from '../../../components/RateBooking';
import { Alert, Button, Card, Loading, Screen } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { BOOKING_STATUS, confirm, dayOf, slotLabel, timeOf } from '../../../lib/bookings';
import { bookingApi } from '../../../lib/endpoints';
import { CONNECTOR_LABEL, directionsUrl, durationLabel, formatPkr } from '../../../lib/stations';
import { colors } from '../../../lib/theme';

function Row({ icon, label, value }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Ionicons name={icon} size={18} color={colors.brand} style={{ marginTop: 1 }} />
      <Text style={{ color: colors.muted, width: 92 }}>{label}</Text>
      <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }}>{value}</Text>
    </View>
  );
}

/** Module 5 — one booking: confirmation, check-in / finish, overstay alert, cancel and reschedule (+ Module 6 rating). */
export default function BookingDetails() {
  const { id, fresh } = useLocalSearchParams();
  const [b, setB] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => bookingApi.get(id).then(setB).catch((e) => setError(parseError(e).message)), [id]);

  // refresh every 30 s while open (overstay minutes, check-in window)
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]));

  const act = async (name, fn) => {
    setBusy(name);
    setError('');
    try {
      setB(await fn());
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy('');
    }
  };

  const cancel = async () => {
    const late = b.lateCancelNow
      ? `\n\nIt is less than 30 minutes before the slot (free cancellation ended at ${timeOf(b.freeCancelUntil)}), so this counts as a late cancellation.`
      : '';
    const ok = await confirm('Cancel this booking?',
      `${slotLabel(b.startAt, b.endAt)} at ${b.stationName}.${late}\nThe slot will be given to other drivers.`, 'Cancel booking');
    if (ok) act('cancel', () => bookingApi.cancel(b.id, null));
  };

  if (!b) return <Screen edges={['bottom']}><Alert>{error}</Alert>{!error ? <Loading /> : null}</Screen>;

  const st = BOOKING_STATUS[b.status];
  return (
    <Screen edges={['bottom']} onRefresh={load}>
      {fresh && b.status === 'CONFIRMED' ? (
        <Alert type="success">
          {fresh === 'rescheduled' ? 'Booking moved to the new time.' : 'Booking confirmed! We also emailed you the details.'}
        </Alert>
      ) : null}

      {b.overstaying ? (
        <View style={{ backgroundColor: colors.redSoft, borderColor: colors.red, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="alert-circle" size={22} color={colors.redLight} />
            <Text style={{ color: colors.redLight, fontWeight: '800', fontSize: 16, flex: 1 }}>
              Overstay · {b.overstayMinutes} min over your slot
            </Text>
          </View>
          <Text style={{ color: colors.redLight, marginTop: 4 }}>
            Your slot ended at {timeOf(b.endAt)}. Please finish charging and move your car — the next driver may be waiting.
          </Text>
        </View>
      ) : null}

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: st.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Ionicons name={st.icon} size={14} color={st.color} />
            <Text style={{ color: st.color, fontWeight: '800', fontSize: 12 }}>{st.label}</Text>
          </View>
          <Text style={{ color: colors.faint, fontSize: 12, marginLeft: 'auto' }}>Booking reference</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 8 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 22, flex: 1 }}>{dayOf(b.startAt)}</Text>
          <Text style={{ color: colors.brand, fontWeight: '800', fontSize: 20, letterSpacing: 1 }}>{b.reference}</Text>
        </View>
        <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800' }}>{timeOf(b.startAt)}–{timeOf(b.endAt)}</Text>
        <Text style={{ color: colors.muted }}>{durationLabel(b.durationMinutes)} session</Text>

        <View style={{ marginTop: 10 }}>
          <Row icon="location" label="Station" value={`${b.stationName}\n${b.stationAddress}`} />
          <Row icon="flash" label="Charger" value={`${b.chargerLabel} · ${CONNECTOR_LABEL[b.connectorType]} · ${Number(b.powerKw)} kW`} />
          <Row icon="car-sport" label="Vehicle" value={`${b.vehicleName} · ${b.currentPercent}% → ${b.targetPercent}%`} />
          <Row icon="wallet" label="Est. cost" value={`${formatPkr(b.estimatedCost)} · ${Number(b.energyKwh)} kWh · ${b.priceLabel}`} />
          {b.checkedInAt ? <Row icon="log-in" label="Checked in" value={timeOf(b.checkedInAt)} /> : null}
          {b.finishedAt ? <Row icon="log-out" label="Finished" value={`${timeOf(b.finishedAt)}${b.overstayMinutes ? ` · ${b.overstayMinutes} min overstay` : ''}`} /> : null}
          {b.cancelledAt ? (
            <Row icon="close-circle" label="Cancelled" value={`${dayOf(b.cancelledAt)} ${timeOf(b.cancelledAt)}${b.lateCancellation ? ' · late cancellation' : ''}${b.cancelReason ? `\n“${b.cancelReason}”` : ''}`} />
          ) : null}
        </View>
      </Card>

      <RateBooking booking={b} onRated={load} />

      {b.status === 'CONFIRMED' ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.brandSoft }}>
          <Ionicons name="information-circle" size={18} color={colors.brand} />
          <Text style={{ color: colors.textSoft, flex: 1, fontSize: 13, lineHeight: 19 }}>
            Check in from <Text style={{ fontWeight: '800' }}>{timeOf(b.checkInOpensAt)}</Text>. If you haven't checked in by{' '}
            <Text style={{ fontWeight: '800' }}>{timeOf(b.noShowAt)}</Text>, the slot is released. You'll get a reminder 30 min before.
          </Text>
        </View>
      ) : null}

      <Alert>{error}</Alert>

      <View style={{ gap: 10, marginTop: 16 }}>
        {b.status === 'CONFIRMED' ? (
          <Button title={b.canCheckIn ? "I'm here — start charging" : `Check-in opens at ${timeOf(b.checkInOpensAt)}`} icon="log-in"
            disabled={!b.canCheckIn} loading={busy === 'in'} onPress={() => act('in', () => bookingApi.checkIn(b.id))} />
        ) : null}
        {b.canFinish ? (
          <Button title="Finish charging & unplug" icon="checkmark-done" variant={b.overstaying ? 'danger' : 'primary'}
            loading={busy === 'finish'} onPress={() => act('finish', () => bookingApi.finish(b.id))} />
        ) : null}
        {b.canReschedule || b.canCancel ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {b.canReschedule ? (
              <Button title="Reschedule" icon="swap-horizontal" variant="secondary" style={{ flex: 1 }}
                onPress={() => router.push({
                  pathname: '/book',
                  params: { stationId: b.stationId, vehicleId: b.vehicleId, chargerId: b.chargerId, rescheduleId: b.id,
                    current: b.currentPercent, target: b.targetPercent, date: b.startAt.slice(0, 10) },
                })} />
            ) : null}
            {b.canCancel ? (
              <Button title="Cancel" icon="close" variant="secondary" style={{ flex: 1 }} loading={busy === 'cancel'} onPress={cancel} />
            ) : null}
          </View>
        ) : null}
        <Button title="Directions" icon="navigate" variant="ghost"
          onPress={() => Linking.openURL(directionsUrl({ latitude: b.latitude, longitude: b.longitude }))} />
      </View>
    </Screen>
  );
}
