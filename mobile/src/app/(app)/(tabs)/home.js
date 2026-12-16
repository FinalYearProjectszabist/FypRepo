import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Logo, Screen } from '../../../components/ui';
import { ROLE_LABEL, useAuth } from '../../../context/AuthContext';
import { slotLabel, BOOKING_STATUS } from '../../../lib/bookings';
import { bookingApi, vehicleApi } from '../../../lib/endpoints';
import { CONNECTOR_LABEL } from '../../../lib/stations';
import { colors, shadow } from '../../../lib/theme';

/** White tile with a red outline icon (2-column grid, M-Tag style). */
function Tile({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress}
      style={({ pressed }) => ({
        width: '48%', aspectRatio: 1.25, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center', padding: 10, marginBottom: 14, opacity: pressed ? 0.8 : 1, ...shadow,
      })}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={colors.accent} />
      </View>
      <Text style={{ color: colors.text, fontWeight: '700', marginTop: 10, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [next, setNext] = useState(null);
  const isDriver = user.role === 'DRIVER';
  const primary = vehicles.find((v) => v.primaryVehicle);

  useFocusEffect(useCallback(() => {
    if (isDriver) {
      vehicleApi.list().then(setVehicles).catch(() => {});
      bookingApi.list().then((l) => setNext(l.upcoming[0] || null)).catch(() => {});
    }
  }, [isDriver]));

  const tiles = isDriver
    ? [
      ['map-outline', 'Find Chargers', () => router.navigate('/stations')],
      ['car-sport-outline', 'My Vehicles', () => router.navigate('/vehicles')],
      ['calendar-outline', 'My Bookings', () => router.navigate('/bookings')],
      ['add-circle-outline', 'Add Vehicle', () => router.push('/vehicle-form')],
      ['shield-checkmark-outline', 'Security', () => router.push('/security')],
      ['person-outline', 'My Profile', () => router.navigate('/profile')],
    ]
    : user.role === 'STATION_OWNER' ? [
      ['flash-outline', 'My Chargers', () => router.navigate('/host')],
      ['add-circle-outline', 'List a Charger', () => router.push('/listing-form')],
      ['storefront-outline', 'Host Details', () => router.push('/host-profile')],
      ['star-outline', 'Ratings', () => router.push('/host-reviews')],
      ['map-outline', 'Find Chargers', () => router.navigate('/stations')],
      ['shield-checkmark-outline', 'Security', () => router.push('/security')],
    ]
    : [
      ['map-outline', 'Find Chargers', () => router.navigate('/stations')],
      ['ribbon-outline', 'Verify Hosts', () => router.navigate('/verify')],
      ['shield-checkmark-outline', 'Security', () => router.push('/security')],
      ['person-outline', 'My Profile', () => router.navigate('/profile')],
      ['key-outline', 'Change Password', () => router.navigate('/profile')],
    ];

  return (
    <Screen>
      {/* Header: logo + profile button */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Logo />
        <Pressable onPress={() => router.navigate('/profile')} hitSlop={8}
          style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="person-outline" size={19} color={colors.accent} />
        </Pressable>
      </View>

      {/* Banner */}
      <LinearGradient colors={['#0a9b60', '#055c38']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ borderRadius: 16, padding: 18, overflow: 'hidden', marginBottom: 8 }}>
        <View style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(225,37,27,0.25)' }} />
        <View style={{ position: 'absolute', right: 18, top: 22 }}>
          <Ionicons name="flash" size={64} color="rgba(255,255,255,0.18)" />
        </View>
        <Text style={{ color: '#c9f0dc', fontWeight: '600' }}>Assalam-o-Alaikum, {user.fullName.split(' ')[0]}</Text>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 4 }}>Charge smarter.{'\n'}Drive further.</Text>
        <Text style={{ color: '#c9f0dc', marginTop: 6, fontSize: 13 }}>
          {isDriver ? 'Compatible chargers, upfront cost, slot booking.' : 'List your chargers and manage bookings.'}
        </Text>
      </LinearGradient>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, marginBottom: 16 }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: i === 0 ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: i === 0 ? colors.accent : colors.borderStrong }} />
        ))}
      </View>

      {/* Primary vehicle card (like M-Tag's balance card) */}
      {isDriver ? (
        <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 18, ...shadow }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="car-sport" size={28} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{primary ? 'Primary vehicle' : ROLE_LABEL[user.role]}</Text>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
                {primary ? `${primary.make} ${primary.model}` : 'No vehicle added'}
              </Text>
              {primary ? (
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>
                  {primary.compatibleConnectors.map((c) => CONNECTOR_LABEL[c]).join(' · ')}
                </Text>
              ) : null}
            </View>
            {primary ? (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: colors.brand, fontSize: 22, fontWeight: '800' }}>{primary.currentBatteryPercent}%</Text>
                <Text style={{ color: colors.muted, fontSize: 11 }}>~{primary.estimatedRangeLeftKm} km left</Text>
              </View>
            ) : null}
          </View>
          <Pressable onPress={() => (primary ? router.navigate('/stations') : router.push('/vehicle-form'))}
            style={({ pressed }) => ({
              marginTop: 14, backgroundColor: colors.brand, borderRadius: 999, paddingVertical: 11, alignItems: 'center',
              flexDirection: 'row', justifyContent: 'center', gap: 8, opacity: pressed ? 0.85 : 1,
            })}>
            <Ionicons name={primary ? 'flash' : 'add'} size={16} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700' }}>{primary ? 'Find a compatible charger' : 'Add your EV'}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Next booking (Module 5) */}
      {next ? (
        <Pressable onPress={() => router.push({ pathname: '/booking/[id]', params: { id: next.id } })}
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 14, padding: 14,
            borderWidth: 1, borderColor: next.overstaying ? colors.red : colors.brand, marginBottom: 18, opacity: pressed ? 0.85 : 1,
          })}>
          <Ionicons name={next.overstaying ? 'alert-circle' : BOOKING_STATUS[next.status].icon} size={26}
            color={next.overstaying ? colors.redLight : colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {next.overstaying ? `Overstay · ${next.overstayMinutes} min over` : next.status === 'CHARGING' ? 'Charging now' : 'Next booking'}
            </Text>
            <Text style={{ color: colors.text, fontWeight: '800' }}>{slotLabel(next.startAt, next.endAt)}</Text>
            <Text style={{ color: colors.textSoft, fontSize: 12 }}>{next.stationName} · {next.chargerLabel}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.faint} />
        </Pressable>
      ) : null}

      {/* Quick actions grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {tiles.map(([icon, label, onPress]) => <Tile key={label} icon={icon} label={label} onPress={onPress} />)}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border }}>
        <Ionicons name={user.mfaEnabled ? 'shield-checkmark' : 'shield-outline'} size={18} color={user.mfaEnabled ? colors.success : colors.amber} />
        <Text style={{ color: colors.textSoft, flex: 1, fontSize: 13 }}>
          Two-step verification is <Text style={{ fontWeight: '800', color: user.mfaEnabled ? colors.successText : colors.amberLight }}>{user.mfaEnabled ? 'ON' : 'OFF'}</Text>
        </Text>
      </View>
    </Screen>
  );
}
