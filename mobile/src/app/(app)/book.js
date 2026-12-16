import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { BatteryBar, Stepper } from '../../components/CostCalculator';
import { Alert, Button, Card, Chip, Loading, Screen, SectionLabel } from '../../components/ui';
import { parseError } from '../../lib/api';
import { BOOKING_STATUS, dayOf, slotLabel, timeOf } from '../../lib/bookings';
import { bookingApi, vehicleApi } from '../../lib/endpoints';
import { CONNECTOR_LABEL, durationLabel, formatPkr } from '../../lib/stations';
import { colors } from '../../lib/theme';

/** Section heading with space above it. */
const Label = (props) => <View style={{ marginTop: 18 }}><SectionLabel {...props} /></View>;

const num = (v) => (v === undefined || v === '' ? null : Number(v));

/** One time slot button. */
function SlotChip({ slot, selected, onPress }) {
  const off = !slot.available;
  return (
    <Pressable disabled={off} onPress={onPress}
      style={{
        width: '31%', borderRadius: 12, borderWidth: 1, paddingVertical: 8, alignItems: 'center', marginBottom: 8,
        borderColor: selected ? colors.brand : colors.border,
        backgroundColor: selected ? colors.brand : off ? colors.slateSoft : '#fff',
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {slot.peak && !off ? <Ionicons name="sunny" size={11} color={selected ? '#fff' : colors.amber} /> : null}
        <Text style={{
          fontWeight: '800', fontSize: 15,
          color: selected ? '#fff' : off ? colors.faint : colors.text,
          textDecorationLine: off ? 'line-through' : 'none',
        }}>{timeOf(slot.start)}</Text>
      </View>
      <Text style={{ fontSize: 11, color: selected ? '#e2f4eb' : off ? colors.faint : colors.muted }}>
        {off ? 'Taken' : formatPkr(slot.cost)}
      </Text>
    </Pressable>
  );
}

/**
 * Module 5 — Time Slot Booking (also used to reschedule).
 * Params: stationId, vehicleId?, chargerId?, rescheduleId? (+ current/target from the booking).
 */
export default function Book() {
  const p = useLocalSearchParams();
  const stationId = num(p.stationId);
  const rescheduleId = num(p.rescheduleId);
  const [vehicles, setVehicles] = useState(null);
  const [vehicleId, setVehicleId] = useState(num(p.vehicleId));
  const [date, setDate] = useState(p.date || null);
  const [current, setCurrent] = useState(num(p.current));
  const [target, setTarget] = useState(num(p.target));
  const [chargerId, setChargerId] = useState(num(p.chargerId));
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null); // slot.start
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef(null);

  useEffect(() => {
    vehicleApi.list().then((list) => {
      setVehicles(list);
      if (!vehicleId && list.length) setVehicleId((list.find((v) => v.primaryVehicle) || list[0]).id);
    }).catch((e) => setError(parseError(e).message));
  }, []);

  useEffect(() => {
    if (!vehicleId || !stationId) return undefined;
    const t = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      try {
        const res = await bookingApi.slots({
          vehicleId, stationId, date: date ?? undefined, currentPercent: current ?? undefined,
          targetPercent: target ?? undefined, rescheduleBookingId: rescheduleId ?? undefined,
        }, ctrl.signal);
        setData(res);
        setError('');
        if (current === null) setCurrent(res.currentPercent);
        if (target === null) setTarget(res.targetPercent);
        if (!date) setDate(res.date);
        const fits = res.chargers.filter((c) => c.compatible && c.slots.length);
        if (!fits.some((c) => c.chargerId === chargerId)) {
          // choose the charger with the earliest free slot
          const best = fits
            .map((c) => ({ c, first: c.slots.find((s) => s.available) }))
            .filter((x) => x.first)
            .sort((a, b) => a.first.start.localeCompare(b.first.start) || a.c.durationMinutes - b.c.durationMinutes)[0];
          setChargerId(best?.c.chargerId ?? fits[0]?.chargerId ?? null);
        }
      } catch (e) {
        if (e?.name !== 'CanceledError') setError(parseError(e).message);
      } finally {
        if (abort.current === ctrl) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [vehicleId, stationId, date, current, target, rescheduleId]);

  useEffect(() => setSelected(null), [chargerId, date, vehicleId, current, target]);

  const charger = data?.chargers.find((c) => c.chargerId === chargerId);
  const slot = charger?.slots.find((s) => s.start === selected);

  const confirmBooking = async () => {
    setSaving(true);
    setError('');
    try {
      const startAt = slot.start.slice(0, 16);
      const b = rescheduleId
        ? await bookingApi.reschedule(rescheduleId, { startAt, chargerId })
        : await bookingApi.create({ vehicleId, stationId, chargerId, startAt, currentPercent: current, targetPercent: target });
      router.replace({ pathname: '/booking/[id]', params: { id: b.id, fresh: rescheduleId ? 'rescheduled' : 'booked' } });
    } catch (e) {
      setError(parseError(e).message);
      // someone else may have taken it: refresh the grid
      setSelected(null);
      bookingApi.slots({ vehicleId, stationId, date, currentPercent: current, targetPercent: target,
        rescheduleBookingId: rescheduleId ?? undefined }).then(setData).catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  if (vehicles && !vehicles.length) {
    return (
      <Screen edges={['bottom']}>
        <Alert type="info">Add your vehicle first — the slot length depends on your car's battery and charging speed.</Alert>
        <Button title="Add vehicle" icon="add" onPress={() => router.push('/vehicle-form')} />
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: rescheduleId ? 'Reschedule' : 'Book a slot' }} />
      {!data ? <><Alert>{error}</Alert>{!error ? <Loading /> : null}</> : (
        <>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{data.stationName}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>
            {rescheduleId ? 'Pick a new time — same car and battery target.' : 'Pick a charger and a time. Slot length comes from your car and battery.'}
          </Text>

          {!rescheduleId && vehicles && vehicles.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
              {vehicles.map((v) => (
                <Chip key={v.id} label={`${v.make} ${v.model}`} icon="car-sport-outline" active={vehicleId === v.id}
                  onPress={() => { setVehicleId(v.id); setCurrent(null); setTarget(null); }} />
              ))}
            </View>
          ) : null}

          {!rescheduleId && current !== null && target !== null ? (
            <Card style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row' }}>
                <Stepper label="Current battery" value={current} min={0} max={95} color={colors.text}
                  onChange={(v) => { setCurrent(v); if (target <= v) setTarget(Math.min(100, v + 5)); }} />
                <Stepper label="Target battery" value={target} min={5} max={100} color={colors.brand}
                  onChange={(v) => { setTarget(v); if (current >= v) setCurrent(Math.max(0, v - 5)); }} />
              </View>
              <BatteryBar current={current} target={target} />
            </Card>
          ) : null}

          <Label>Day</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {data.bookableDates.map((d, i) => {
              const active = d === date;
              return (
                <Pressable key={d} onPress={() => setDate(d)}
                  style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, alignItems: 'center',
                    borderColor: active ? colors.brand : colors.border, backgroundColor: active ? colors.brand : '#fff' }}>
                  <Text style={{ fontSize: 11, color: active ? '#e2f4eb' : colors.muted }}>
                    {i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dayOf(d).split(' ')[0]}
                  </Text>
                  <Text style={{ fontWeight: '800', color: active ? '#fff' : colors.text }}>{dayOf(d).split(' ').slice(1).join(' ')}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Label right={loading ? <ActivityIndicator color={colors.brand} size="small" /> : null}>Charger</Label>
          {data.unavailableReason ? <Alert type="warning">{data.unavailableReason}</Alert> : null}
          <View style={{ gap: 8 }}>
            {data.chargers.map((c) => {
              const active = c.chargerId === chargerId;
              const free = c.slots.filter((s) => s.available).length;
              return (
                <Pressable key={c.chargerId} disabled={!c.compatible} onPress={() => setChargerId(c.chargerId)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1,
                    borderColor: active ? colors.brand : colors.border, backgroundColor: active ? colors.brandSoft : '#fff',
                    opacity: c.compatible ? 1 : 0.55 }}>
                  <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={18} color={active ? colors.brand : colors.faint} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>
                      {c.label} · <Text style={{ color: colors.brand }}>{CONNECTOR_LABEL[c.connectorType]}</Text> · {Number(c.powerKw)} kW
                    </Text>
                    <Text style={{ color: c.compatible ? colors.muted : colors.redLight, fontSize: 12, marginTop: 2 }}>
                      {c.compatible
                        ? `${durationLabel(c.durationMinutes)} session · ${c.priceLabel} · ${free} free slot${free === 1 ? '' : 's'}`
                        : `✕ ${c.note}`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {charger ? (
            <>
              <Label>Start time</Label>
              {charger.slots.length ? (
                <>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {charger.slots.map((s) => (
                      <SlotChip key={s.start} slot={s} selected={s.start === selected} onPress={() => setSelected(s.start)} />
                    ))}
                    {charger.slots.length % 3 === 2 ? <View style={{ width: '31%' }} /> : null}
                  </View>
                  <Text style={{ color: colors.faint, fontSize: 11 }}>
                    <Ionicons name="sunny" size={11} color={colors.amber} /> peak hours (higher price) · crossed out = already booked
                  </Text>
                </>
              ) : (
                <Text style={{ color: colors.muted }}>No times left on this day — try another day or charger.</Text>
              )}
            </>
          ) : null}

          <Alert>{error}</Alert>

          {slot ? (
            <Card style={{ marginTop: 16, borderColor: colors.brand }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{rescheduleId ? 'New time' : 'Your booking'}</Text>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17, marginTop: 2 }}>{slotLabel(slot.start, slot.end)}</Text>
              <Text style={{ color: colors.textSoft, marginTop: 4 }}>
                {charger.label} ({CONNECTOR_LABEL[charger.connectorType]}) · {current}% → {target}% · {Number(charger.energyKwh)} kWh
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
                <Text style={{ color: colors.muted, flex: 1 }}>Estimated cost</Text>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 22 }}>{formatPkr(slot.cost)}</Text>
              </View>
              <Text style={{ color: colors.faint, fontSize: 11, marginTop: 6, lineHeight: 16 }}>
                Check in from 10 min before. Not checked in 15 min after the start → slot released.
                Free cancellation until 30 min before.
              </Text>
              <Button title={rescheduleId ? 'Confirm new time' : 'Confirm booking'} icon={BOOKING_STATUS.CONFIRMED.icon}
                loading={saving} onPress={confirmBooking} style={{ marginTop: 12 }} />
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
