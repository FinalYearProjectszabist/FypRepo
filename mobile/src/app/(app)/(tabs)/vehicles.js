import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Alert as RNAlert, Text, View } from 'react-native';
import { Alert, Badge, Button, Card, Loading, Screen, Title } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { vehicleApi } from '../../../lib/endpoints';
import { CONNECTORS, CONNECTOR_LABEL } from '../../../lib/stations';
import { colors } from '../../../lib/theme';

function BatteryBar({ percent }) {
  const c = percent < 20 ? ['#f43f5e', '#f87171'] : percent < 50 ? ['#f59e0b', '#fde047'] : ['#10b981', '#22d3ee'];
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
      <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${percent}%`, height: '100%' }} />
    </View>
  );
}

function Stat({ k, v }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{k}</Text>
      <Text style={{ color: colors.text, fontWeight: '700', marginTop: 2 }}>{v}</Text>
    </View>
  );
}

export default function Vehicles() {
  const [vehicles, setVehicles] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => vehicleApi.list().then(setVehicles).catch((e) => setError(parseError(e).message)), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const remove = (v) => RNAlert.alert('Remove vehicle', `Remove ${v.make} ${v.model}?`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Remove', style: 'destructive',
      onPress: () => vehicleApi.remove(v.id).then(load).catch((e) => setError(parseError(e).message)),
    },
  ]);

  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <Title sub="Your connector type and battery size decide which chargers fit and what charging will cost.">
        My vehicles
      </Title>
      <Button title="Add vehicle" icon="add" onPress={() => router.push('/vehicle-form')} style={{ marginBottom: 16 }} />
      <Alert>{error}</Alert>
      {vehicles === null ? <Loading /> : vehicles.length === 0 ? (
        <Card><Text style={{ color: colors.muted, textAlign: 'center' }}>No vehicles yet. Add your EV to get started.</Text></Card>
      ) : vehicles.map((v) => (
        <Card key={v.id} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{v.make} {v.model}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{v.year}{v.licensePlate ? ` · ${v.licensePlate}` : ''}</Text>
            </View>
            {v.primaryVehicle ? <Badge label="Primary" color={colors.brandLight} bg={colors.brandSoft} /> : null}
          </View>
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Stat k="Main port" v={CONNECTOR_LABEL[v.connectorType]} />
            <Stat k="Battery" v={`${Number(v.batteryCapacityKwh)} kWh`} />
            <Stat k="Range" v={`${v.rangeKm} km`} />
          </View>

          {/* Module 3: what this car can plug into */}
          <View style={{ marginTop: 14, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.03)' }}>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>COMPATIBLE CHARGERS</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {CONNECTORS.map((c) => {
                const ok = v.compatibleConnectors.includes(c.value);
                const viaCcs2 = ok && c.value === 'TYPE2' && v.connectorType !== 'TYPE2' && !v.additionalConnectors.includes('TYPE2');
                return (
                  <View key={c.value} style={{
                    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
                    backgroundColor: ok ? colors.brandSoft : 'transparent', borderWidth: 1, borderColor: ok ? 'rgba(16,185,129,0.3)' : colors.border,
                  }}>
                    <Ionicons name={ok ? 'checkmark' : 'close'} size={12} color={ok ? colors.brandLight : colors.faint} />
                    <Text style={{ color: ok ? colors.brandLight : colors.faint, fontSize: 12, fontWeight: '600', textDecorationLine: ok ? 'none' : 'line-through' }}>
                      {c.label}{viaCcs2 ? ' (via CCS2)' : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
            {(v.maxAcPowerKw || v.maxDcPowerKw) ? (
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>
                {v.maxAcPowerKw ? `AC up to ${Number(v.maxAcPowerKw)} kW` : ''}
                {v.maxAcPowerKw && v.maxDcPowerKw ? ' · ' : ''}
                {v.maxDcPowerKw ? `DC up to ${Number(v.maxDcPowerKw)} kW` : ''}
              </Text>
            ) : null}
          </View>

          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{v.currentBatteryPercent}% charged</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>~{v.estimatedRangeLeftKm} km left</Text>
            </View>
            <BatteryBar percent={v.currentBatteryPercent} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Button title="Edit" variant="secondary" small icon="create-outline"
              onPress={() => router.push({ pathname: '/vehicle-form', params: { id: String(v.id) } })} />
            <Button title="Remove" variant="secondary" small icon="trash-outline" onPress={() => remove(v)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
