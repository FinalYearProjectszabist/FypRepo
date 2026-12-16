import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert, Button, Card, Chip, Field, Loading, Screen, SectionLabel, ToggleRow } from '../../components/ui';
import { parseError } from '../../lib/api';
import { hostApi } from '../../lib/endpoints';
import { perKwhEquivalent, PRICE_RULES } from '../../lib/marketplace';
import { AREAS, CONNECTORS, FACILITIES, formatPkr, hhmm, PRICING_MODEL } from '../../lib/stations';
import { colors } from '../../lib/theme';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const str = (v) => (v === null || v === undefined ? '' : String(v));
const newCharger = (n) => ({
  key: `new-${Date.now()}-${n}`, id: null, label: `Charger ${n}`, connectorType: 'TYPE2', powerKw: '7',
  pricingModel: 'PER_KWH', price: '', status: 'AVAILABLE',
});
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Validates one charger; returns { field: message }. */
function chargerErrors(c, home) {
  const e = {};
  if (blank(c.label)) e.label = 'Label is required';
  const kw = Number(c.powerKw);
  if (blank(c.powerKw) || Number.isNaN(kw) || kw < 3 || kw > 350) e.powerKw = 'Power must be 3-350 kW';
  else if (home && kw > 22) e.powerKw = 'Home chargers are at most 22 kW';
  if (home && c.connectorType !== 'TYPE2') e.connectorType = 'Home chargers are AC (Type 2)';
  const r = PRICE_RULES[c.pricingModel];
  const p = Number(c.price);
  if (blank(c.price) || Number.isNaN(p)) e.price = 'Price is required';
  else if (p < r.min || p > r.max) e.price = `Rs ${r.min}–${r.max} ${r.unit}`;
  return e;
}

function ChargerEditor({ c, index, home, errors, onChange, onRemove, canRemove }) {
  const set = (k) => (v) => onChange({ ...c, [k]: v });
  const rule = PRICE_RULES[c.pricingModel];
  const eq = perKwhEquivalent(c.pricingModel, c.price, c.powerKw);
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, letterSpacing: 0.8, flex: 1 }}>CHARGER {index + 1}</Text>
        {canRemove ? (
          <Pressable onPress={onRemove} hitSlop={8}>
            <Text style={{ color: colors.redLight, fontWeight: '700', fontSize: 12 }}>Remove</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Label" placeholder="Wallbox" style={{ flex: 1.4 }} value={c.label} onChangeText={set('label')} error={errors.label} />
        <Field label="Power (kW)" keyboardType="decimal-pad" style={{ flex: 1 }} value={c.powerKw} onChangeText={set('powerKw')}
          error={errors.powerKw} />
      </View>
      <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>Connector</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: errors.connectorType ? 4 : 14 }}>
        {CONNECTORS.filter((x) => !home || x.value === 'TYPE2').map((x) => (
          <Chip key={x.value} label={`${x.label} · ${x.hint}`} active={c.connectorType === x.value} onPress={() => set('connectorType')(x.value)} />
        ))}
      </View>
      {errors.connectorType ? <Text style={{ color: colors.redLight, fontSize: 12, marginBottom: 10 }}>{errors.connectorType}</Text> : null}

      <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>Pricing</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        {Object.entries(PRICING_MODEL).map(([k, m]) => (
          <Chip key={k} label={m.label} icon={m.icon} active={c.pricingModel === k} onPress={() => set('pricingModel')(k)} />
        ))}
      </View>
      <Field label={`Price (Rs ${rule.unit})`} placeholder={rule.placeholder} keyboardType="decimal-pad"
        value={c.price} onChangeText={set('price')} error={errors.price}
        hint={eq ? `≈ ${formatPkr(eq)}/kWh for drivers comparing prices${c.pricingModel === 'FIXED' ? ' (20 kWh session)' : ''}`
          : `Allowed: Rs ${rule.min}–${rule.max} ${rule.unit}`} />
      <ToggleRow label="Out of service" hint="Drivers can't book this charger"
        value={c.status === 'OUT_OF_SERVICE'} onValueChange={(on) => set('status')(on ? 'OUT_OF_SERVICE' : 'AVAILABLE')} />
    </Card>
  );
}

/** Module 6 — Home Owner Charger Listing + Home Charger Pricing Set (create and edit). */
export default function ListingForm() {
  const { id } = useLocalSearchParams();
  const [hostType, setHostType] = useState(null);
  const [v, setV] = useState({
    name: '', description: '', address: '', city: 'Islamabad', latitude: '', longitude: '', facilities: ['PARKING'],
    peakOn: false, peakStart: '18:00', peakEnd: '22:00', peakMultiplier: '1.2',
  });
  const [chargers, setChargers] = useState([newCharger(1)]);
  const [errors, setErrors] = useState({});
  const [chargerErrs, setChargerErrs] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const state = await hostApi.profile();
        setHostType(state.profile?.hostType || 'HOME_OWNER');
        if (!id) {
          if (state.profile) setV((x) => ({ ...x, address: state.profile.address, city: state.profile.city }));
          return;
        }
        const l = await hostApi.listing(id);
        setV({
          name: l.name, description: l.description || '', address: l.address, city: l.city,
          latitude: str(l.latitude), longitude: str(l.longitude), facilities: l.facilities,
          peakOn: !!l.peakMultiplier, peakStart: hhmm(l.peakStart) || '18:00', peakEnd: hhmm(l.peakEnd) || '22:00',
          peakMultiplier: l.peakMultiplier ? String(Number(l.peakMultiplier)) : '1.2',
        });
        setChargers(l.chargers.map((c) => ({
          key: `c-${c.id}`, id: c.id, label: c.label, connectorType: c.connectorType, powerKw: String(Number(c.powerKw)),
          pricingModel: c.pricingModel, price: String(Number(c.price)), status: c.status === 'OUT_OF_SERVICE' ? 'OUT_OF_SERVICE' : 'AVAILABLE',
        })));
      } catch (e) {
        setError(parseError(e).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const home = hostType === 'HOME_OWNER';
  const set = (k) => (val) => setV((x) => ({ ...x, [k]: val }));
  const toggleFacility = (f) => set('facilities')(v.facilities.includes(f) ? v.facilities.filter((x) => x !== f) : [...v.facilities, f]);

  const locate = async () => {
    setLocating(true);
    setError('');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') throw new Error('Location permission denied — type the coordinates instead');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setV((x) => ({ ...x, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) }));
    } catch (e) {
      setError(e.message || 'Could not get your location');
    } finally {
      setLocating(false);
    }
  };

  const validate = () => {
    const e = {};
    if (blank(v.name) || v.name.trim().length < 3) e.name = 'Name must be 3-100 characters';
    if (blank(v.address) || v.address.trim().length < 5) e.address = 'Address is required';
    if (blank(v.city)) e.city = 'City is required';
    const lat = Number(v.latitude);
    const lng = Number(v.longitude);
    if (blank(v.latitude) || Number.isNaN(lat) || lat < 23.5 || lat > 37.2) e.latitude = 'Latitude in Pakistan: 23.5–37.2';
    if (blank(v.longitude) || Number.isNaN(lng) || lng < 60.8 || lng > 77.9) e.longitude = 'Longitude in Pakistan: 60.8–77.9';
    if (v.peakOn) {
      if (!TIME.test(v.peakStart)) e.peakStart = 'HH:mm';
      if (!TIME.test(v.peakEnd)) e.peakEnd = 'HH:mm';
      const m = Number(v.peakMultiplier);
      if (Number.isNaN(m) || m <= 1 || m > 2) e.peakMultiplier = 'Above 1.0, at most 2.0';
    }
    const ce = chargers.map((c) => chargerErrors(c, home));
    const labels = chargers.map((c) => c.label.trim().toLowerCase());
    labels.forEach((l, i) => { if (l && labels.indexOf(l) !== i) ce[i].label = 'Each charger needs its own name'; });
    setErrors(e);
    setChargerErrs(ce);
    return !Object.keys(e).length && ce.every((x) => !Object.keys(x).length);
  };

  const submit = async () => {
    setError('');
    if (!validate()) { setError('Please correct the highlighted fields'); return; }
    setBusy(true);
    const body = {
      name: v.name.trim(), description: v.description.trim() || null, address: v.address.trim(), city: v.city.trim(),
      latitude: Number(v.latitude), longitude: Number(v.longitude), facilities: v.facilities,
      chargers: chargers.map((c) => ({
        id: c.id, label: c.label.trim(), connectorType: c.connectorType, powerKw: Number(c.powerKw),
        pricingModel: c.pricingModel, price: Number(c.price), status: c.status,
      })),
      peakStart: v.peakOn ? v.peakStart : null,
      peakEnd: v.peakOn ? v.peakEnd : null,
      peakMultiplier: v.peakOn ? Number(v.peakMultiplier) : null,
    };
    try {
      const saved = id ? await hostApi.update(id, body) : await hostApi.create(body);
      if (id) router.back();
      else router.replace({ pathname: '/listing/[id]', params: { id: saved.id, created: 1 } });
    } catch (e) {
      const { message, fieldErrors } = parseError(e);
      setErrors(fieldErrors || {});
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Screen edges={[]}><Loading /></Screen>;
  const maxChargers = home ? 2 : 10;

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: id ? 'Edit listing' : 'List a charger' }} />
      <Alert>{error}</Alert>

      <SectionLabel>Listing</SectionLabel>
      <Field label="Listing name" placeholder={home ? "Huzaifa's Home Charger" : 'Cafe Beans — EV parking'}
        value={v.name} onChangeText={set('name')} error={errors.name} />
      <Field label="Description (optional)" placeholder="Covered driveway, ring the bell at gate 2" multiline
        value={v.description} onChangeText={set('description')} error={errors.description} />

      <SectionLabel>Location</SectionLabel>
      <Field label="Address" value={v.address} onChangeText={set('address')} error={errors.address} />
      <Field label="City" value={v.city} onChangeText={set('city')} error={errors.city} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Latitude" keyboardType="decimal-pad" placeholder="33.6950" style={{ flex: 1 }}
          value={v.latitude} onChangeText={set('latitude')} error={errors.latitude} />
        <Field label="Longitude" keyboardType="decimal-pad" placeholder="73.0120" style={{ flex: 1 }}
          value={v.longitude} onChangeText={set('longitude')} error={errors.longitude} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        <Chip label={locating ? 'Locating…' : 'Use my location'} icon="locate" onPress={locate} />
        {AREAS.filter((a) => a.lat).map((a) => (
          <Chip key={a.value} label={a.label} icon="pin-outline"
            onPress={() => setV((x) => ({ ...x, city: a.label, latitude: String(a.lat), longitude: String(a.lng) }))} />
        ))}
      </View>

      <SectionLabel>Facilities</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {FACILITIES.map((f) => (
          <Chip key={f.value} label={f.label} icon={v.facilities.includes(f.value) ? 'checkmark' : undefined}
            active={v.facilities.includes(f.value)} onPress={() => toggleFacility(f.value)} />
        ))}
      </View>

      <SectionLabel right={<Text style={{ color: colors.faint, fontSize: 12 }}>{chargers.length}/{maxChargers}</Text>}>
        Chargers & pricing
      </SectionLabel>
      {home ? (
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>
          Home listings: up to 2 AC (Type 2) chargers of at most 22 kW.
        </Text>
      ) : null}
      {chargers.map((c, i) => (
        <ChargerEditor key={c.key} c={c} index={i} home={home} errors={chargerErrs[i] || {}} canRemove={chargers.length > 1}
          onChange={(nc) => setChargers((list) => list.map((x) => (x.key === c.key ? nc : x)))}
          onRemove={() => setChargers((list) => list.filter((x) => x.key !== c.key))} />
      ))}
      {chargers.length < maxChargers ? (
        <Button title="Add another charger" icon="add" variant="secondary" small style={{ marginBottom: 18 }}
          onPress={() => setChargers((list) => [...list, newCharger(list.length + 1)])} />
      ) : null}

      <Card style={{ marginBottom: 18 }}>
        <ToggleRow label="Peak-hour pricing" hint="Charge more in busy hours (prices × multiplier)"
          value={v.peakOn} onValueChange={set('peakOn')} />
        {v.peakOn ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Field label="From" placeholder="18:00" style={{ flex: 1 }} value={v.peakStart} onChangeText={set('peakStart')} error={errors.peakStart} />
            <Field label="To" placeholder="22:00" style={{ flex: 1 }} value={v.peakEnd} onChangeText={set('peakEnd')} error={errors.peakEnd} />
            <Field label="× price" keyboardType="decimal-pad" style={{ flex: 1 }} value={v.peakMultiplier}
              onChangeText={set('peakMultiplier')} error={errors.peakMultiplier} />
          </View>
        ) : null}
      </Card>

      {!id ? (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          <Ionicons name="calendar-outline" size={16} color={colors.muted} />
          <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }}>
            New listings open every day 08:00–22:00. Change the hours and block days in the calendar next.
          </Text>
        </View>
      ) : null}
      <Button title={id ? 'Save changes' : 'Publish listing'} icon="checkmark" loading={busy} onPress={submit} />
    </Screen>
  );
}
