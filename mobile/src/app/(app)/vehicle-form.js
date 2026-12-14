import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Alert, Button, Chip, Field, Loading, Screen, SectionLabel } from '../../components/ui';
import { parseError } from '../../lib/api';
import { vehicleApi } from '../../lib/endpoints';
import { CONNECTORS } from '../../lib/stations';
import { colors } from '../../lib/theme';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

// Quick-fill presets for EVs common in Pakistan (approximate values) — same as the web app.
const PRESETS = [
  { make: 'BYD', model: 'Atto 3', batteryCapacityKwh: '60.48', connectorType: 'CCS2', additionalConnectors: [], maxAcPowerKw: '7', maxDcPowerKw: '88', rangeKm: '420' },
  { make: 'MG', model: 'ZS EV', batteryCapacityKwh: '51', connectorType: 'CCS2', additionalConnectors: [], maxAcPowerKw: '7', maxDcPowerKw: '76', rangeKm: '320' },
  { make: 'Hyundai', model: 'Ioniq 5', batteryCapacityKwh: '72.6', connectorType: 'CCS2', additionalConnectors: [], maxAcPowerKw: '11', maxDcPowerKw: '220', rangeKm: '480' },
  { make: 'Nissan', model: 'Leaf', batteryCapacityKwh: '40', connectorType: 'CHADEMO', additionalConnectors: ['TYPE2'], maxAcPowerKw: '6.6', maxDcPowerKw: '50', rangeKm: '270' },
  { make: 'Honeta', model: 'Seagull', batteryCapacityKwh: '30.08', connectorType: 'TYPE2', additionalConnectors: [], maxAcPowerKw: '6.6', maxDcPowerKw: '', rangeKm: '305' },
];

const EMPTY = {
  make: '', model: '', year: String(new Date().getFullYear()), batteryCapacityKwh: '', connectorType: 'CCS2',
  additionalConnectors: [], maxAcPowerKw: '', maxDcPowerKw: '', rangeKm: '', currentBatteryPercent: '80',
  licensePlate: '', primaryVehicle: false,
};

const schema = {
  make: rules.make,
  model: rules.model,
  year: rules.year,
  batteryCapacityKwh: rules.batteryCapacityKwh,
  connectorType: rules.connectorType,
  rangeKm: rules.rangeKm,
  currentBatteryPercent: rules.currentBatteryPercent,
  licensePlate: rules.licensePlate,
  maxAcPowerKw: rules.maxAcPowerKw,
  maxDcPowerKw: rules.maxDcPowerKw,
};

const str = (v) => (v === null || v === undefined ? '' : String(v));

export default function VehicleForm() {
  const { id } = useLocalSearchParams();
  const form = useForm(EMPTY, schema);
  const { values, setValues } = form;
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    vehicleApi.list().then((list) => {
      const v = list.find((x) => String(x.id) === String(id));
      if (v) {
        setValues({
          make: v.make, model: v.model, year: str(v.year), batteryCapacityKwh: str(v.batteryCapacityKwh),
          connectorType: v.connectorType, additionalConnectors: v.additionalConnectors || [],
          maxAcPowerKw: str(v.maxAcPowerKw), maxDcPowerKw: str(v.maxDcPowerKw), rangeKm: str(v.rangeKm),
          currentBatteryPercent: str(v.currentBatteryPercent), licensePlate: v.licensePlate || '', primaryVehicle: v.primaryVehicle,
        });
      }
    }).catch((e) => setError(parseError(e).message)).finally(() => setLoading(false));
  }, [id, setValues]);

  const toggleExtra = (c) => setValues((v) => ({
    ...v,
    additionalConnectors: v.additionalConnectors.includes(c)
      ? v.additionalConnectors.filter((x) => x !== c) : [...v.additionalConnectors, c],
  }));

  const submit = async () => {
    setError('');
    if (!form.validateAll()) { setError('Please correct the highlighted fields'); return; }
    setBusy(true);
    const body = {
      ...values,
      year: +values.year,
      batteryCapacityKwh: +values.batteryCapacityKwh,
      rangeKm: +values.rangeKm,
      currentBatteryPercent: +values.currentBatteryPercent,
      licensePlate: values.licensePlate.trim() || null,
      additionalConnectors: values.additionalConnectors.filter((c) => c !== values.connectorType),
      maxAcPowerKw: values.maxAcPowerKw === '' ? null : +values.maxAcPowerKw,
      maxDcPowerKw: values.maxDcPowerKw === '' ? null : +values.maxDcPowerKw,
    };
    try {
      if (id) await vehicleApi.update(id, body); else await vehicleApi.create(body);
      router.back();
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      form.setErrors(fieldErrors);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: id ? 'Edit vehicle' : 'Add vehicle' }} />
      {loading ? <Loading /> : (
        <>
          {!id ? (
            <View style={{ marginBottom: 16 }}>
              <SectionLabel>Quick fill</SectionLabel>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {PRESETS.map((p) => (
                  <Chip key={p.model} label={`${p.make} ${p.model}`} icon="flash-outline"
                    onPress={() => { setValues((v) => ({ ...v, ...p })); form.setErrors({}); }} />
                ))}
              </ScrollView>
            </View>
          ) : null}
          <Alert>{error}</Alert>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Make" placeholder="BYD" style={{ flex: 1 }} {...form.field('make')} />
            <Field label="Model" placeholder="Atto 3" style={{ flex: 1 }} {...form.field('model')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Year" keyboardType="number-pad" maxLength={4} style={{ flex: 1 }} {...form.field('year')} />
            <Field label="Reg. no. (optional)" placeholder="LEA-1234" autoCapitalize="characters" style={{ flex: 1.3 }}
              {...form.field('licensePlate')} />
          </View>

          <SectionLabel>Main connector</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {CONNECTORS.map((c) => (
              <Chip key={c.value} label={`${c.label} · ${c.hint}`} active={values.connectorType === c.value}
                onPress={() => form.set('connectorType')(c.value)} />
            ))}
          </View>

          <SectionLabel>Extra ports / adapters (optional)</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CONNECTORS.filter((c) => c.value !== values.connectorType).map((c) => (
              <Chip key={c.value} label={c.label} icon={values.additionalConnectors.includes(c.value) ? 'checkmark' : 'add'}
                active={values.additionalConnectors.includes(c.value)} onPress={() => toggleExtra(c.value)} />
            ))}
          </View>
          <Text style={{ color: colors.faint, fontSize: 12, marginTop: 6, marginBottom: 16 }}>
            {values.connectorType === 'CCS2'
              ? 'CCS2 cars can already use Type 2 AC chargers (the top half of the CCS2 inlet is Type 2).'
              : 'Multi-connector cars, e.g. Nissan Leaf: CHAdeMO for DC + Type 2 for AC.'}
          </Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Battery (kWh)" keyboardType="decimal-pad" style={{ flex: 1 }} {...form.field('batteryCapacityKwh')} />
            <Field label="Range (km)" keyboardType="number-pad" style={{ flex: 1 }} {...form.field('rangeKm')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Max AC (kW)" keyboardType="decimal-pad" placeholder="e.g. 7" hint="Optional" style={{ flex: 1 }}
              {...form.field('maxAcPowerKw')} />
            <Field label="Max DC (kW)" keyboardType="decimal-pad" placeholder="e.g. 88" hint="Empty if no DC port" style={{ flex: 1 }}
              {...form.field('maxDcPowerKw')} />
          </View>

          <Field label="Current battery (%)" keyboardType="number-pad" maxLength={3} {...form.field('currentBatteryPercent')} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 16 }}>
            {['10', '25', '50', '80', '100'].map((p) => (
              <Chip key={p} label={`${p}%`} active={values.currentBatteryPercent === p} onPress={() => form.set('currentBatteryPercent')(p)} />
            ))}
          </View>

          <Pressable onPress={() => form.set('primaryVehicle')(!values.primaryVehicle)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Ionicons name={values.primaryVehicle ? 'checkbox' : 'square-outline'} size={22}
              color={values.primaryVehicle ? colors.brand : colors.muted} />
            <Text style={{ color: colors.textSoft, flex: 1 }}>Use as my primary vehicle (used for compatibility and cost estimates)</Text>
          </Pressable>
          <Button title="Save vehicle" onPress={submit} loading={busy} />
        </>
      )}
    </Screen>
  );
}
