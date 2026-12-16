import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Alert, Badge, Button, Card, Chip, Field, Loading, Screen, SectionLabel } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { BOOKING_STATUS, confirm, dayOf, timeOf } from '../../../lib/bookings';
import { hostApi } from '../../../lib/endpoints';
import {
  HOURS_PRESETS, MONTH_NAMES, parseTime, shiftMonth, showTime, VERIFICATION, WEEKDAYS,
} from '../../../lib/marketplace';
import { colors } from '../../../lib/theme';

const sortWindows = (list) => [...list].sort((a, b) =>
  WEEKDAYS.findIndex(([d]) => d === a.day) - WEEKDAYS.findIndex(([d]) => d === b.day) || a.opensAt.localeCompare(b.opensAt));
const norm = (w) => ({ day: w.day, opensAt: String(w.opensAt).slice(0, 5), closesAt: String(w.closesAt).slice(0, 5) });

/** One weekday row of the weekly-hours editor. */
function DayRow({ day, short, windows, onRemove, onAdd }) {
  const [adding, setAdding] = useState(false);
  const [from, setFrom] = useState('09:00');
  const [to, setTo] = useState('17:00');
  const [err, setErr] = useState('');
  const add = () => {
    const a = parseTime(from);
    const b = parseTime(to);
    if (!a || !b) { setErr('Use HH:mm in 15-min steps (24:00 = midnight)'); return; }
    if (a >= b) { setErr('Closing must be after opening'); return; }
    if (windows.some((w) => a < w.closesAt && w.opensAt < b)) { setErr('Overlaps another window'); return; }
    if (windows.length >= 3) { setErr('At most 3 windows a day'); return; }
    onAdd({ day, opensAt: a, closesAt: b });
    setAdding(false);
    setErr('');
  };
  return (
    <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <Text style={{ width: 40, color: colors.text, fontWeight: '800' }}>{short}</Text>
        {windows.length ? windows.map((w) => (
          <Pressable key={w.opensAt} onPress={() => onRemove(w)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 13 }}>{showTime(w.opensAt)}–{showTime(w.closesAt)}</Text>
            <Ionicons name="close" size={13} color={colors.brand} />
          </Pressable>
        )) : <Text style={{ color: colors.faint, fontSize: 13 }}>Closed</Text>}
        {windows.length < 3 ? (
          <Pressable onPress={() => setAdding(!adding)} hitSlop={6} style={{ marginLeft: 'auto' }}>
            <Ionicons name={adding ? 'remove-circle-outline' : 'add-circle-outline'} size={22} color={colors.brand} />
          </Pressable>
        ) : null}
      </View>
      {adding ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginLeft: 40 }}>
          <TextInput value={from} onChangeText={setFrom} placeholder="09:00" style={timeInput} />
          <Text style={{ color: colors.muted }}>to</Text>
          <TextInput value={to} onChangeText={setTo} placeholder="17:00" style={timeInput} />
          <Button title="Add" small onPress={add} />
        </View>
      ) : null}
      {err ? <Text style={{ color: colors.redLight, fontSize: 12, marginTop: 4, marginLeft: 40 }}>{err}</Text> : null}
    </View>
  );
}
const timeInput = {
  borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
  width: 72, color: colors.text, backgroundColor: '#fff', textAlign: 'center',
};

/** Module 6 — Home Charger Availability Calendar: weekly hours, blocked days and bookings per day. */
export default function ListingCalendar() {
  const { id, created } = useLocalSearchParams();
  const [listing, setListing] = useState(null);
  const [cal, setCal] = useState(null);
  const [month, setMonth] = useState(null);
  const [windows, setWindows] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(created ? 'Listing published! Set your hours and block days you are away.' : '');
  const [busy, setBusy] = useState('');

  const loadMonth = useCallback(async (m) => {
    const c = await hostApi.calendar(id, m);
    setCal(c);
    setMonth(c.month);
    return c;
  }, [id]);

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        const [l, c] = await Promise.all([hostApi.listing(id), hostApi.calendar(id, month || undefined)]);
        setListing(l);
        setCal(c);
        setMonth(c.month);
        setWindows(c.weeklyHours.map(norm));
        setDirty(false);
      } catch (e) {
        setError(parseError(e).message);
      }
    })();
  }, [id]));

  const run = async (key, fn) => {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy('');
    }
  };

  const saveHours = () => run('hours', async () => {
    const r = await hostApi.setHours(id, windows);
    setWindows(r.windows.map(norm));
    setDirty(false);
    await loadMonth(month);
    setListing(await hostApi.listing(id));
    setNotice(r.bookingsOutsideHours
      ? `Hours saved. ${r.bookingsOutsideHours} upcoming booking(s) are outside the new hours — they still stand.`
      : 'Opening hours saved.');
  });

  const changeMonth = (n) => run('month', async () => { await loadMonth(shiftMonth(month, n)); setSelected(null); });

  const day = selected && cal ? cal.days.find((d) => d.date === selected) : null;

  const block = () => run('block', async () => {
    const c = await hostApi.block(id, day.date, reason.trim() || null);
    setCal(c);
    setReason('');
  });
  const unblock = () => run('block', async () => setCal(await hostApi.unblock(id, day.date)));

  const remove = async () => {
    if (!(await confirm('Delete listing?', 'Drivers will no longer see it. This cannot be undone.', 'Delete'))) return;
    run('delete', async () => { await hostApi.remove(id); router.back(); });
  };

  if (!listing || !cal || !windows) {
    return <Screen edges={[]}>{error ? <Alert>{error}</Alert> : <Loading />}</Screen>;
  }

  const v = VERIFICATION[listing.verificationStatus];
  // Monday-first grid with leading blanks
  const first = cal.days[0].date;
  const [y, m] = first.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...cal.days];
  const todayMonth = cal.today.slice(0, 7);

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: 'Calendar & listing' }} />
      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      <Card style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{listing.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>{listing.address}, {listing.city}</Text>
          </View>
          {listing.badge ? <Badge label={listing.badge} icon="shield-checkmark" color={colors.successText} bg={colors.successSoft} />
            : <Badge label={v.label} icon={v.icon} color={v.color} bg={v.bg} />}
        </View>
        <Text style={{ color: listing.visibilityNote ? colors.amberLight : colors.successText, fontSize: 12, marginTop: 8, fontWeight: '600' }}>
          {listing.visibilityNote || '● Live for drivers'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button title="Edit" icon="create-outline" small variant="secondary" style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/listing-form', params: { id } })} />
          <Button title="Driver view" icon="eye-outline" small variant="secondary" style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/station/[id]', params: { id } })} />
        </View>
      </Card>

      {/* Weekly hours */}
      <SectionLabel right={dirty ? <Text style={{ color: colors.amberLight, fontSize: 12, fontWeight: '700' }}>Unsaved</Text> : null}>
        Weekly opening hours
      </SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        {HOURS_PRESETS.map((p) => (
          <Chip key={p.label} label={p.label} onPress={() => { setWindows(p.make()); setDirty(true); }} />
        ))}
      </View>
      <Card style={{ paddingVertical: 4, marginBottom: 10 }}>
        {WEEKDAYS.map(([d, short]) => (
          <DayRow key={d} day={d} short={short} windows={windows.filter((w) => w.day === d).sort((a, b) => a.opensAt.localeCompare(b.opensAt))}
            onRemove={(w) => { setWindows((list) => list.filter((x) => x !== w)); setDirty(true); }}
            onAdd={(w) => { setWindows((list) => sortWindows([...list, w])); setDirty(true); }} />
        ))}
      </Card>
      <Button title="Save hours" icon="time" disabled={!dirty || !windows.length} loading={busy === 'hours'} onPress={saveHours}
        style={{ marginBottom: 6 }} />
      {!windows.length ? <Text style={{ color: colors.redLight, fontSize: 12 }}>Add at least one window — pause the listing to close it completely.</Text> : null}

      {/* Month view */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 10 }}>
        <Pressable onPress={() => changeMonth(-1)} disabled={month <= todayMonth} hitSlop={10} style={{ opacity: month <= todayMonth ? 0.3 : 1 }}>
          <Ionicons name="chevron-back" size={22} color={colors.brand} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', color: colors.text, fontWeight: '800', fontSize: 16 }}>
          {MONTH_NAMES[m - 1]} {y}
        </Text>
        <Pressable onPress={() => changeMonth(1)} hitSlop={10}>
          <Ionicons name="chevron-forward" size={22} color={colors.brand} />
        </Pressable>
      </View>
      <Card style={{ padding: 10 }}>
        <View style={{ flexDirection: 'row' }}>
          {WEEKDAYS.map(([d, s]) => (
            <Text key={d} style={{ flex: 1, textAlign: 'center', color: colors.muted, fontSize: 11, fontWeight: '700' }}>{s}</Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {cells.map((c, i) => {
            if (!c) return <View key={`b${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
            const isSel = c.date === selected;
            const isToday = c.date === cal.today;
            const bg = c.blocked ? colors.redSoft : c.open ? colors.brandSoft : colors.slateSoft;
            const fg = c.blocked ? colors.redLight : c.open ? colors.brand : colors.faint;
            return (
              <Pressable key={c.date} onPress={() => setSelected(c.date)} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
                <View style={{
                  flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: bg,
                  borderWidth: isSel ? 2 : isToday ? 1 : 0, borderColor: isSel ? colors.text : colors.brand, opacity: c.past ? 0.45 : 1,
                }}>
                  <Text style={{ color: fg, fontWeight: '800', fontSize: 13 }}>{Number(c.date.slice(8))}</Text>
                  {c.bookings.length ? (
                    <View style={{ flexDirection: 'row', gap: 2, marginTop: 2 }}>
                      {c.bookings.slice(0, 3).map((b) => <View key={b.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent }} />)}
                    </View>
                  ) : c.blocked ? <Ionicons name="ban" size={10} color={fg} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10, justifyContent: 'center' }}>
          {[[colors.brandSoft, 'Open'], [colors.slateSoft, 'Closed'], [colors.redSoft, 'Blocked']].map(([c, l]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c }} />
              <Text style={{ color: colors.muted, fontSize: 11 }}>{l}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />
            <Text style={{ color: colors.muted, fontSize: 11 }}>Booking</Text>
          </View>
        </View>
      </Card>

      {day ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{dayOf(day.date)}</Text>
          <Text style={{ color: day.blocked ? colors.redLight : colors.muted, marginTop: 2 }}>
            {day.blocked ? `Blocked${day.blockReason ? ` · ${day.blockReason}` : ''}` : day.hours}
          </Text>
          {day.bookings.length ? (
            <View style={{ marginTop: 10, gap: 8 }}>
              {day.bookings.map((b) => {
                const st = BOOKING_STATUS[b.status] || BOOKING_STATUS.CONFIRMED;
                return (
                  <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name={st.icon} size={18} color={st.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{timeOf(b.startAt)}–{timeOf(b.endAt)} · {b.chargerLabel}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>{b.driverName} · {b.reference} · {st.label}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : <Text style={{ color: colors.faint, fontSize: 13, marginTop: 8 }}>No bookings this day.</Text>}
          {day.past ? null : day.blocked ? (
            <Button title="Unblock this day" icon="lock-open-outline" variant="secondary" small loading={busy === 'block'}
              onPress={unblock} style={{ marginTop: 12 }} />
          ) : day.bookings.some((b) => ['CONFIRMED', 'CHARGING'].includes(b.status)) ? (
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 10 }}>
              Days with bookings can't be blocked — drivers are counting on them.
            </Text>
          ) : (
            <View style={{ marginTop: 12 }}>
              <Field label="Reason (optional)" placeholder="Away / maintenance" value={reason} onChangeText={setReason} maxLength={100} />
              <Button title="Block this day" icon="ban" variant="danger" small loading={busy === 'block'} onPress={block} />
            </View>
          )}
        </Card>
      ) : (
        <Text style={{ color: colors.faint, fontSize: 12, marginTop: 8, textAlign: 'center' }}>
          Tap a day to see its bookings or block it.
        </Text>
      )}

      <Button title="Delete listing" icon="trash-outline" variant="ghost" loading={busy === 'delete'} onPress={remove}
        style={{ marginTop: 24 }} />
    </Screen>
  );
}
