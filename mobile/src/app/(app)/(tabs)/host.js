import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert, Badge, Button, Card, Loading, Screen, SectionLabel, Stars, Title } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { dayOf, NOTIFICATION_ICON, timeOf } from '../../../lib/bookings';
import { hostApi, notificationApi } from '../../../lib/endpoints';
import { BUSINESS_TYPE_LABEL, HOST_TYPE_LABEL, VERIFICATION } from '../../../lib/marketplace';
import { CATEGORY_LABEL, formatPkr } from '../../../lib/stations';
import { colors } from '../../../lib/theme';

function Stat({ label, value }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function ListingCard({ l, onToggle, busy }) {
  const v = VERIFICATION[l.verificationStatus];
  return (
    <Card style={{ marginBottom: 12 }} onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.id } })}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
            {CATEGORY_LABEL[l.category].toUpperCase()} · {l.city.toUpperCase()}
          </Text>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 3 }} numberOfLines={1}>{l.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>{l.address}</Text>
        </View>
        {l.badge ? <Badge label={l.badge} icon="shield-checkmark" color={colors.successText} bg={colors.successSoft} />
          : <Badge label={v.label} icon={v.icon} color={v.color} bg={v.bg} />}
      </View>
      {l.visibilityNote ? (
        <Text style={{ color: l.listed ? colors.amberLight : colors.muted, fontSize: 12, marginTop: 8 }}>
          <Ionicons name={l.listed ? 'eye-off-outline' : 'pause-circle-outline'} size={12} /> {l.visibilityNote}
        </Text>
      ) : (
        <Text style={{ color: colors.successText, fontSize: 12, marginTop: 8, fontWeight: '700' }}>● Live for drivers</Text>
      )}
      <View style={{ marginTop: 8, gap: 2 }}>
        {l.chargers.map((c) => (
          <Text key={c.id} style={{ color: colors.textSoft, fontSize: 13 }}>
            {c.label} · {Number(c.powerKw)} kW · <Text style={{ fontWeight: '700' }}>{c.priceLabel}</Text>
            {c.status === 'OUT_OF_SERVICE' ? <Text style={{ color: colors.redLight }}> · out of service</Text> : null}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          <Ionicons name="time-outline" size={12} /> Today: {l.hoursToday}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Stars value={Number(l.rating)} size={11} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>{Number(l.rating).toFixed(1)} ({l.reviewCount})</Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{l.upcomingBookings} upcoming</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Button title="Calendar" icon="calendar-outline" small variant="secondary" style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.id } })} />
        <Button title="Edit" icon="create-outline" small variant="secondary" style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/listing-form', params: { id: l.id } })} />
        <Button title={l.listed ? 'Pause' : 'Resume'} icon={l.listed ? 'pause' : 'play'} small variant="secondary"
          loading={busy} style={{ flex: 1 }} onPress={onToggle} />
      </View>
    </Card>
  );
}

/** Module 6 — the station owner's marketplace home: host registration, listings, earnings, alerts. */
export default function Host() {
  const [state, setState] = useState(null);
  const [data, setData] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, l, n] = await Promise.all([hostApi.profile(), hostApi.listings(), notificationApi.list()]);
      setState(p);
      setData(l);
      setAlerts(n);
      setError('');
    } catch (e) {
      setError(parseError(e).message);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = async (l) => {
    setBusyId(l.id);
    try {
      await hostApi.setListed(l.id, !l.listed);
      await load();
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const profile = state?.profile;
  const v = profile ? VERIFICATION[profile.status] : null;
  const items = alerts?.items ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <Title sub="List your chargers, set prices and hours, and earn from every session">My chargers</Title>
      <Alert>{error}</Alert>
      {!state || !data ? (!error ? <Loading /> : null) : (
        <>
          {!profile ? (
            <Card style={{ marginBottom: 16, borderColor: colors.brand }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="storefront" size={24} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>Become a charging host</Text>
                  <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
                    Register as a home owner or business partner. We verify your details, then drivers can book your charger.
                  </Text>
                </View>
              </View>
              <Button title="Register as host" icon="arrow-forward" style={{ marginTop: 14 }}
                onPress={() => router.push('/host-profile')} />
            </Card>
          ) : (
            <Card style={{ marginBottom: 16 }} onPress={() => router.push('/host-profile')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: v.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={profile.hostType === 'BUSINESS' ? 'storefront' : 'home'} size={24} color={v.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>{profile.displayName}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>
                    {HOST_TYPE_LABEL[profile.hostType]}
                    {profile.businessType ? ` · ${BUSINESS_TYPE_LABEL[profile.businessType]}` : ''} · {profile.city}
                  </Text>
                </View>
                <Badge label={profile.status === 'VERIFIED' ? profile.badgeLabel : v.label} icon={v.icon} color={v.color} bg={v.bg} />
              </View>
              {profile.status === 'PENDING' ? (
                <Text style={{ color: colors.amberLight, fontSize: 13, marginTop: 10 }}>
                  An admin is checking your details. Your listings go live with the "{profile.badgeLabel}" badge once verified.
                </Text>
              ) : profile.status === 'REJECTED' ? (
                <Text style={{ color: colors.redLight, fontSize: 13, marginTop: 10 }}>
                  <Text style={{ fontWeight: '800' }}>Reason: </Text>{profile.reviewNote} — tap to update your details.
                </Text>
              ) : null}
            </Card>
          )}

          {data.listings.length ? (
            <Card style={{ flexDirection: 'row', marginBottom: 16, paddingVertical: 14 }}>
              <Stat label="Upcoming bookings" value={data.upcomingBookings} />
              <Stat label="Sessions done" value={data.completedSessions} />
              <Stat label="Earned" value={formatPkr(data.earnings)} />
              <Pressable style={{ flex: 1 }} onPress={() => router.push('/host-reviews')}>
                <Stat label="Rating · reviews ›" value={`${Number(data.averageRating).toFixed(1)}★`} />
              </Pressable>
            </Card>
          ) : null}

          <SectionLabel right={profile ? (
            <Pressable onPress={() => router.push('/host-reviews')} hitSlop={8}>
              <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Reviews ›</Text>
            </Pressable>
          ) : null}>Listings</SectionLabel>
          {data.listings.map((l) => <ListingCard key={l.id} l={l} busy={busyId === l.id} onToggle={() => toggle(l)} />)}
          {!data.listings.length ? (
            <Card style={{ alignItems: 'center', paddingVertical: 22, marginBottom: 12 }}>
              <Ionicons name="flash-outline" size={30} color={colors.faint} />
              <Text style={{ color: colors.muted, marginTop: 6, textAlign: 'center' }}>
                {profile ? 'No chargers listed yet.' : 'Register first, then list your charger.'}
              </Text>
            </Card>
          ) : null}
          <Button title="List a charger" icon="add" disabled={!profile} onPress={() => router.push('/listing-form')} />

          <View style={{ marginTop: 22 }}><SectionLabel>Alerts</SectionLabel></View>
          {items.length ? (
            <Card style={{ paddingVertical: 4 }}>
              {items.slice(0, 5).map((n, i) => {
                const [icon, color] = NOTIFICATION_ICON[n.type] || ['notifications', colors.brand];
                return (
                  <View key={n.id} style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                    <Ionicons name={icon} size={20} color={color} style={{ marginTop: 1 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: n.read ? '600' : '800' }}>{n.title}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }} numberOfLines={3}>{n.message.split('\n\n')[0]}</Text>
                      <Text style={{ color: colors.faint, fontSize: 11, marginTop: 2 }}>{dayOf(n.createdAt)} · {timeOf(n.createdAt)}</Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          ) : <Text style={{ color: colors.faint }}>New bookings, ratings and verification updates appear here.</Text>}
        </>
      )}
    </Screen>
  );
}
