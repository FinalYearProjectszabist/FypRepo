import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import QueueCard from '../../../components/QueueCard';
import { Alert, Button, Card, Loading, Screen, SectionLabel, Title } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { BOOKING_STATUS, dayOf, NOTIFICATION_ICON, slotLabel, timeOf } from '../../../lib/bookings';
import { bookingApi, notificationApi, queueApi } from '../../../lib/endpoints';
import { CONNECTOR_LABEL, formatPkr } from '../../../lib/stations';
import { colors } from '../../../lib/theme';

function BookingCard({ b }) {
  const st = BOOKING_STATUS[b.status];
  return (
    <Card onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })}
      style={{ marginBottom: 10, borderColor: b.overstaying ? colors.red : colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={st.icon} size={14} color={st.color} />
        <Text style={{ color: st.color, fontWeight: '800', fontSize: 12 }}>{st.label}</Text>
        {b.overstaying ? <Text style={{ color: colors.redLight, fontWeight: '800', fontSize: 12 }}>· Overstay {b.overstayMinutes} min</Text> : null}
        <Text style={{ color: colors.faint, fontSize: 12, marginLeft: 'auto' }}>{b.reference}</Text>
      </View>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 6 }}>{slotLabel(b.startAt, b.endAt)}</Text>
      <Text style={{ color: colors.textSoft, marginTop: 2 }}>{b.stationName}</Text>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }}>
          {b.chargerLabel} · {CONNECTOR_LABEL[b.connectorType]} · {b.vehicleName}
        </Text>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{formatPkr(b.estimatedCost)}</Text>
      </View>
      {b.canCheckIn ? (
        <Text style={{ color: colors.successText, fontWeight: '700', fontSize: 12, marginTop: 6 }}>Check-in is open — tap to start charging</Text>
      ) : null}
    </Card>
  );
}

/** Module 5 — My bookings, my place in a queue, and booking alerts. */
export default function Bookings() {
  const [data, setData] = useState(null);
  const [queue, setQueue] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, q, n] = await Promise.all([bookingApi.list(), queueApi.mine(), notificationApi.list()]);
      setData(list);
      setQueue(q);
      setAlerts(n);
      setError('');
    } catch (e) {
      setError(parseError(e).message);
    }
  }, []);

  // poll while the tab is open: queue position, wait time and new alerts change on their own
  useFocusEffect(useCallback(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]));

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const readAll = async () => {
    await notificationApi.readAll().catch(() => {});
    load();
  };

  const items = alerts?.items ?? [];
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title sub="Booked slots, your place in line and alerts">My bookings</Title>
      <Alert>{error}</Alert>
      {!data ? (!error ? <Loading /> : null) : (
        <>
          <QueueCard entry={queue} onChange={load} />

          <SectionLabel>Upcoming</SectionLabel>
          {data.upcoming.length ? data.upcoming.map((b) => <BookingCard key={b.id} b={b} />) : (
            <Card style={{ alignItems: 'center', paddingVertical: 22, marginBottom: 10 }}>
              <Ionicons name="calendar-outline" size={30} color={colors.faint} />
              <Text style={{ color: colors.muted, marginTop: 6, textAlign: 'center' }}>No upcoming bookings.</Text>
              <Button title="Find a charger" icon="map" small style={{ marginTop: 12 }} onPress={() => router.navigate('/stations')} />
            </Card>
          )}

          <View style={{ marginTop: 10 }}>
            <SectionLabel right={alerts?.unread ? (
              <Pressable onPress={readAll} hitSlop={8}>
                <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Mark {alerts.unread} as read</Text>
              </Pressable>
            ) : null}>Alerts</SectionLabel>
          </View>
          {items.length ? (
            <Card style={{ paddingVertical: 4, marginBottom: 10 }}>
              {(showAll ? items : items.slice(0, 4)).map((n, i) => {
                const [icon, color] = NOTIFICATION_ICON[n.type] || ['notifications', colors.brand];
                return (
                  <Pressable key={n.id} disabled={!n.bookingId}
                    onPress={() => router.push({ pathname: '/booking/[id]', params: { id: n.bookingId } })}
                    style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                    <Ionicons name={icon} size={20} color={color} style={{ marginTop: 1 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: n.read ? '600' : '800' }}>{n.title}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }} numberOfLines={3}>{n.message.split('\n\n')[0]}</Text>
                      <Text style={{ color: colors.faint, fontSize: 11, marginTop: 2 }}>{dayOf(n.createdAt)} · {timeOf(n.createdAt)}</Text>
                    </View>
                    {!n.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginTop: 6 }} /> : null}
                  </Pressable>
                );
              })}
              {items.length > 4 ? (
                <Pressable onPress={() => setShowAll(!showAll)} style={{ paddingVertical: 10, alignItems: 'center' }}>
                  <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>{showAll ? 'Show less' : `Show all ${items.length}`}</Text>
                </Pressable>
              ) : null}
            </Card>
          ) : <Text style={{ color: colors.faint, marginBottom: 10 }}>Reminders, overstay and queue alerts will appear here.</Text>}

          {data.past.length ? (
            <>
              <View style={{ marginTop: 10 }}><SectionLabel>Past</SectionLabel></View>
              {data.past.map((b) => <BookingCard key={b.id} b={b} />)}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
