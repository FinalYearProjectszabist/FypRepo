import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import CostCalculator from '../../../components/CostCalculator';
import { Alert, Badge, Button, Card, Loading, Screen, SectionLabel, Stars } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { parseError } from '../../../lib/api';
import { compatibilityApi, stationApi } from '../../../lib/endpoints';
import {
  AVAILABILITY, CATEGORY_LABEL, CHARGER_STATUS, COMPATIBILITY, CONNECTOR_LABEL, directionsUrl, distanceLabel,
  FACILITY_LABEL, formatPkr, hhmm, hoursLabel, SEVERITY, VERDICT,
} from '../../../lib/stations';
import { colors } from '../../../lib/theme';

const num = (v) => (v === undefined || v === '' ? undefined : Number(v));

/** Pre Booking Compatibility Warning (Module 3) result. */
function PreBookingResult({ result, onPick }) {
  const v = VERDICT[result.verdict];
  return (
    <View style={{ borderRadius: 16, padding: 16, backgroundColor: v.bg, borderWidth: 1, borderColor: v.color, marginTop: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={v.icon} size={22} color={v.color} />
        <Text style={{ color: v.color, fontWeight: '800', fontSize: 16, flex: 1 }}>{v.label}</Text>
      </View>
      <Text style={{ color: v.color, opacity: 0.85, fontSize: 12, marginTop: 4 }}>
        {result.vehicle.name} · {result.chargerLabel || 'no suitable charger'}
        {result.effectivePowerKw ? ` · charges at ${Number(result.effectivePowerKw)} kW` : ''}
      </Text>
      <View style={{ marginTop: 10, gap: 8 }}>
        {result.checks.map((c, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: SEVERITY[c.severity].color }} />
            <Text style={{ color: colors.textSoft, flex: 1, lineHeight: 20 }}>
              <Text style={{ color: SEVERITY[c.severity].color, fontWeight: '800', fontSize: 11 }}>{c.severity}  </Text>
              {c.message}
            </Text>
          </View>
        ))}
      </View>
      {result.recommendedChargerId ? (
        <Button title={`Switch to ${result.recommendedChargerLabel} (recommended)`} variant="secondary" small
          onPress={() => onPick(result.recommendedChargerId)} style={{ marginTop: 12 }} />
      ) : null}
    </View>
  );
}

export default function StationDetails() {
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const isDriver = user?.role === 'DRIVER';
  const id = params.id;
  const lat = num(params.lat);
  const lng = num(params.lng);
  const vehicleId = num(params.vehicleId);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [chargerId, setChargerId] = useState(null);
  const [check, setCheck] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    stationApi.get(id, lat, lng, vehicleId)
      .then((d) => {
        setData(d);
        // pre-select the fastest charger that fits and is free
        const best = d.chargers
          .filter((c) => c.compatible !== false && c.status === 'AVAILABLE')
          .sort((a, b) => Number(b.effectivePowerKw ?? b.powerKw) - Number(a.effectivePowerKw ?? a.powerKw))[0];
        setChargerId(best?.id ?? null);
      })
      .catch((e) => setError(parseError(e).message));
  }, [id, lat, lng, vehicleId]);

  const runCheck = async (cid = chargerId) => {
    setChecking(true);
    setError('');
    try {
      setCheck(await compatibilityApi.preBookingCheck({ vehicleId, stationId: Number(id), chargerId: cid, lat, lng }));
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setChecking(false);
    }
  };

  const pick = (cid) => {
    setChargerId(cid);
    if (check) runCheck(cid);
  };

  if (!data) {
    return <Screen edges={[]}><Alert>{error}</Alert>{!error ? <Loading /> : null}</Screen>;
  }

  const s = data.summary;
  const a = AVAILABILITY[s.availability];
  const compat = s.compatibility ? COMPATIBILITY[s.compatibility] : null;

  return (
    <Screen edges={['bottom']}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Badge label={a.label} color={a.text} bg={a.bg} />
        <Badge label={CATEGORY_LABEL[s.category]} />
        {s.status !== 'OPERATIONAL' ? <Badge label={s.status} color={colors.redLight} bg={colors.redSoft} /> : null}
      </View>
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 10 }}>{s.name}</Text>
      <Text style={{ color: colors.muted, marginTop: 2 }}>{s.address}, {s.city}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <Stars value={Number(s.rating)} size={16} />
        <Text style={{ color: colors.text, fontWeight: '700' }}>{Number(s.rating).toFixed(1)}</Text>
        <Text style={{ color: colors.faint }}>{s.reviewCount} reviews</Text>
      </View>
      {data.description ? <Text style={{ color: colors.textSoft, marginTop: 10, lineHeight: 20 }}>{data.description}</Text> : null}

      {compat ? (
        <View style={{ marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: compat.bg }}>
          <Text style={{ color: compat.color, fontWeight: '800' }}>{compat.label} — {data.vehicle.name}</Text>
          <Text style={{ color: compat.color, opacity: 0.85, fontSize: 12, marginTop: 2 }}>
            {s.compatibleChargers} of {data.chargers.length} chargers fit
            {s.effectiveMaxPowerKw ? ` · fastest for your car: ${Number(s.effectiveMaxPowerKw)} kW` : ''}
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        {[
          ['Free now', `${s.availableChargers}/${s.totalChargers}`],
          ['Max power', `${Number(s.maxPowerKw)} kW`],
          s.distanceKm !== null ? ['Distance', distanceLabel(s.distanceKm)] : ['From', formatPkr(s.minPricePerKwh)],
        ].map(([k, v]) => (
          <Card key={k} style={{ flex: 1, padding: 12 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>{v}</Text>
            <Text style={{ color: colors.muted, fontSize: 11 }}>{k}</Text>
          </Card>
        ))}
      </View>

      <View style={{ marginTop: 20 }}>
        <SectionLabel>{vehicleId ? 'Chargers — pick one to check' : 'Chargers'}</SectionLabel>
        {data.chargers.map((c) => {
          const selected = vehicleId && chargerId === c.id;
          return (
            <Pressable key={c.id} disabled={!vehicleId} onPress={() => pick(c.id)}
              style={{
                borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 8,
                borderColor: selected ? colors.brand : colors.border,
                backgroundColor: selected ? colors.brandSoft : '#fff',
                opacity: c.compatible === false ? 0.65 : 1,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {vehicleId ? (
                  <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={18}
                    color={selected ? colors.brand : colors.faint} />
                ) : null}
                <Text style={{ color: colors.textSoft, width: 46 }}>{c.label}</Text>
                <Text style={{ color: colors.brand, fontWeight: '700', width: 72 }}>{CONNECTOR_LABEL[c.connectorType]}</Text>
                <Text style={{ color: colors.text }}>{Number(c.powerKw)} kW</Text>
                <Text style={{ color: CHARGER_STATUS[c.status].color, fontSize: 12, fontWeight: '700', marginLeft: 'auto' }}>
                  {CHARGER_STATUS[c.status].label}
                </Text>
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, marginLeft: vehicleId ? 28 : 0 }}>
                {c.priceLabel || `${formatPkr(c.pricePerKwh)}/kWh`}
              </Text>
              {c.compatible !== null && c.compatible !== undefined ? (
                <Text style={{ color: c.compatible ? colors.successText : colors.redLight, fontSize: 12, marginTop: 4, marginLeft: vehicleId ? 28 : 0 }}>
                  {c.compatible ? '✓ ' : '✕ '}{c.compatibilityNote}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
        {!vehicleId ? (
          <Text style={{ color: colors.faint, fontSize: 12 }}>
            Select your vehicle in Find Chargers → Filters → Compatibility to see which chargers fit.
          </Text>
        ) : null}
      </View>

      {data.peak ? (
        <Text style={{ color: data.peak.peakNow ? colors.amberLight : colors.muted, fontSize: 12, marginTop: 2 }}>
          Peak hours {hhmm(data.peak.start)}–{hhmm(data.peak.end)} · prices ×{Number(data.peak.multiplier)}
          {data.peak.peakNow ? ' · peak now' : ''}
        </Text>
      ) : null}

      {isDriver ? (
        <CostCalculator stationId={id} vehicleId={vehicleId} peak={data.peak}
          selectedChargerId={vehicleId ? chargerId : null} onPickCharger={vehicleId ? pick : undefined} />
      ) : null}

      <Alert>{error}</Alert>
      {check ? <PreBookingResult result={check} onPick={pick} /> : null}

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 18 }}>
        <View style={{ flex: 1 }}>
          <SectionLabel>Opening hours</SectionLabel>
          <Text style={{ color: colors.textSoft }}>{hoursLabel(s)}</Text>
          <Text style={{ color: s.openNow ? colors.successText : colors.faint, fontWeight: '700', fontSize: 12, marginTop: 2 }}>
            {s.openNow ? 'Open now' : 'Closed now'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <SectionLabel>Facilities</SectionLabel>
          <Text style={{ color: colors.textSoft, lineHeight: 20 }}>
            {s.facilities.length ? s.facilities.map((f) => FACILITY_LABEL[f]).join(' · ') : 'None listed'}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
        <Button title="Directions" icon="navigate" variant="secondary" onPress={() => Linking.openURL(directionsUrl(s))} style={{ flex: 1 }} />
        {vehicleId ? (
          check && check.verdict !== 'BLOCKED'
            ? <Button title="Book slot · soon" disabled style={{ flex: 1 }} />
            : <Button title="Check & book" icon="shield-checkmark" loading={checking} onPress={() => runCheck()} style={{ flex: 1 }} />
        ) : (
          <Button title="Book a slot" disabled style={{ flex: 1 }} />
        )}
      </View>
    </Screen>
  );
}
