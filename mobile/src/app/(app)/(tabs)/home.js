import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Logo, Screen } from '../../../components/ui';
import { ROLE_LABEL, useAuth } from '../../../context/AuthContext';
import { vehicleApi } from '../../../lib/endpoints';
import { colors } from '../../../lib/theme';

function Tile({ icon, title, children, cta, onPress }) {
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandSoft }}>
          <Ionicons name={icon} size={20} color={colors.brandLight} />
        </View>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 }}>{title}</Text>
      </View>
      <View style={{ marginTop: 10 }}>{children}</View>
      {cta ? <Button title={cta} variant="secondary" small onPress={onPress} style={{ marginTop: 12, alignSelf: 'flex-start' }} /> : null}
    </Card>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const isDriver = user.role === 'DRIVER';
  const primary = vehicles.find((v) => v.primaryVehicle);

  useFocusEffect(useCallback(() => {
    if (isDriver) vehicleApi.list().then(setVehicles).catch(() => {});
  }, [isDriver]));

  const stats = isDriver
    ? [['Vehicles', vehicles.length], ['Battery', primary ? `${primary.currentBatteryPercent}%` : '—'], ['Range', primary ? `${primary.estimatedRangeLeftKm} km` : '—']]
    : [['Chargers', 0], ['Bookings', 0], ['Earnings', 'Rs 0']];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Logo />
        <Badge label={ROLE_LABEL[user.role]} color={colors.brandLight} bg={colors.brandSoft} />
      </View>

      <LinearGradient colors={['rgba(16,185,129,0.25)', 'rgba(15,26,43,0.9)', 'rgba(6,182,212,0.18)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ borderRadius: 22, padding: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 16 }}>
        <Text style={{ color: colors.brandLight, fontWeight: '600' }}>Welcome back</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 2 }}>
          Hi, {user.fullName.split(' ')[0]} 👋
        </Text>
        <Text style={{ color: colors.textSoft, marginTop: 6, lineHeight: 20 }}>
          {isDriver ? 'Find compatible chargers, see the cost upfront, and book a slot.'
            : 'List your chargers, set your rates and track usage from one place.'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          {stats.map(([k, v]) => (
            <View key={k} style={{ flex: 1, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(5,10,20,0.45)', padding: 10 }}>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{k}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <Tile icon="map" title="Find chargers" cta="Open map" onPress={() => router.navigate('/stations')}>
        <Text style={{ color: colors.muted, lineHeight: 20 }}>
          Search nearby stations by connector, price, rating and facilities — see who is free right now.
        </Text>
      </Tile>
      {isDriver ? (
        <Tile icon="car-sport" title="Primary vehicle" cta={primary ? 'Manage vehicles' : 'Add your EV'}
          onPress={() => router.navigate('/vehicles')}>
          {primary ? (
            <>
              <Text style={{ color: colors.text, fontWeight: '600' }}>{primary.make} {primary.model} ({primary.year})</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>
                Fits: {primary.compatibleConnectors.join(' · ')}
              </Text>
            </>
          ) : (
            <Text style={{ color: colors.muted }}>Add your car so we only show chargers that fit its connector.</Text>
          )}
        </Tile>
      ) : null}
      <Tile icon="shield-checkmark" title="Account security" cta="Security settings" onPress={() => router.push('/security')}>
        <Text style={{ color: colors.muted }}>
          Two-step verification is{' '}
          <Text style={{ color: user.mfaEnabled ? colors.brandLight : colors.amberLight, fontWeight: '700' }}>
            {user.mfaEnabled ? 'ON' : 'OFF'}
          </Text>
        </Text>
      </Tile>
    </Screen>
  );
}
