import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { parseError } from '../lib/api';
import { costApi, vehicleApi } from '../lib/endpoints';
import { CONNECTOR_LABEL, durationLabel, formatPkr, hhmm, PRICING_MODEL } from '../lib/stations';
import { colors, shadow } from '../lib/theme';
import { Alert, Badge, Chip } from './ui';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** − 30 % + control. */
export function Stepper({ label, value, onChange, min, max, color }) {
  const btn = (icon, delta) => (
    <Pressable onPress={() => onChange(clamp(value + delta, min, max))} hitSlop={6}
      style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.borderStrong,
        alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
      <Ionicons name={icon} size={18} color={colors.brand} />
    </Pressable>
  );
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
        {btn('remove', -5)}
        <Text style={{ color, fontSize: 22, fontWeight: '800', minWidth: 56, textAlign: 'center' }}>{value}%</Text>
        {btn('add', 5)}
      </View>
    </View>
  );
}

/** Battery bar: solid = current charge, light green = what this session adds. */
export function BatteryBar({ current, target }) {
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ height: 14, borderRadius: 7, backgroundColor: colors.slateSoft, overflow: 'hidden', flexDirection: 'row' }}>
        <View style={{ width: `${current}%`, backgroundColor: colors.brand }} />
        <View style={{ width: `${target - current}%`, backgroundColor: '#8fd9b6' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ color: colors.faint, fontSize: 10 }}>0%</Text>
        <Text style={{ color: colors.faint, fontSize: 10 }}>80% · DC slows down</Text>
        <Text style={{ color: colors.faint, fontSize: 10 }}>100%</Text>
      </View>
    </View>
  );
}

function EstimateRow({ e, cheapest, fastest, selected, onPress }) {
  const model = PRICING_MODEL[e.pricingModel];
  const out = e.status === 'OUT_OF_SERVICE';
  const usable = e.compatible && !out;
  return (
    <Pressable onPress={usable ? onPress : undefined}
      style={{
        borderRadius: 14, borderWidth: 1, padding: 12, marginTop: 8,
        borderColor: selected ? colors.brand : colors.border,
        backgroundColor: selected ? colors.brandSoft : '#fff',
        opacity: usable ? 1 : 0.6,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{e.label}</Text>
        <Text style={{ color: colors.brand, fontWeight: '700' }}>{CONNECTOR_LABEL[e.connectorType]}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{e.priceLabel}</Text>
        <Text style={{ color: usable ? colors.text : colors.faint, fontWeight: '800', fontSize: 18, marginLeft: 'auto' }}>
          {e.compatible ? formatPkr(e.cost) : '—'}
        </Text>
      </View>
      {e.compatible ? (
        <>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 6 }}>
            <Text style={{ color: colors.textSoft, fontSize: 12 }}>
              <Ionicons name="time-outline" size={12} /> {durationLabel(e.minutes)}
            </Text>
            <Text style={{ color: colors.textSoft, fontSize: 12 }}>
              <Ionicons name="flash-outline" size={12} /> {Number(e.energyKwh)} kWh @ {Number(e.effectivePowerKw)} kW
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <Badge label={model.label} icon={model.icon} />
            {cheapest ? <Badge label="Cheapest" icon="wallet-outline" color={colors.successText} bg={colors.successSoft} /> : null}
            {fastest ? <Badge label="Fastest" icon="speedometer-outline" color={colors.brand} bg={colors.brandSoft} /> : null}
            {e.peakMinutes > 0 && Number(e.peakSurcharge) > 0 ? (
              <Badge label={`Peak +${formatPkr(e.peakSurcharge)}`} icon="trending-up" color={colors.amberLight} bg={colors.amberSoft} />
            ) : null}
            {out ? <Badge label="Out of service" color={colors.redLight} bg={colors.redSoft} /> : null}
          </View>
        </>
      ) : (
        <Text style={{ color: colors.redLight, fontSize: 12, marginTop: 4 }}>✕ {e.note}</Text>
      )}
    </Pressable>
  );
}

/**
 * Module 4 — Cost Calculator / Pre Charge Cost Preview.
 * Current & target battery → required kWh → time and price on every charger (per kWh, per minute or
 * fixed), with peak/off-peak pricing and a "cheaper after peak" tip.
 */
export default function CostCalculator({ stationId, vehicleId: fixedVehicleId, peak, selectedChargerId, onPickCharger }) {
  const [vehicles, setVehicles] = useState(null);
  const [vehicleId, setVehicleId] = useState(fixedVehicleId ?? null);
  const [current, setCurrent] = useState(null);
  const [target, setTarget] = useState(null);
  const [start, setStart] = useState(null); // null = now, else "HH:mm"
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const abort = useRef(null);

  // Without a vehicle from the search screen, let the driver pick one of theirs here.
  useEffect(() => {
    vehicleApi.list()
      .then((list) => {
        setVehicles(list);
        if (!fixedVehicleId && list.length) setVehicleId(list[0].id);
      })
      .catch(() => setVehicles([]));
  }, [fixedVehicleId]);

  useEffect(() => {
    if (!vehicleId) return undefined;
    const t = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      try {
        const res = await costApi.estimate({
          vehicleId, stationId: Number(stationId),
          currentPercent: current ?? undefined, targetPercent: target ?? undefined, startTime: start ?? undefined,
        }, ctrl.signal);
        setResult(res);
        setError('');
        if (current === null) setCurrent(res.currentPercent);
        if (target === null) setTarget(res.targetPercent);
      } catch (e) {
        if (e?.name !== 'CanceledError') setError(parseError(e).message);
      } finally {
        if (abort.current === ctrl) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [vehicleId, stationId, current, target, start]);

  const changeVehicle = (id) => {
    setVehicleId(id);
    setCurrent(null); // use that car's own battery level
    setTarget(null);
  };

  const setCur = (v) => {
    setCurrent(v);
    if (target !== null && target <= v) setTarget(Math.min(100, v + 5));
  };
  const setTgt = (v) => {
    setTarget(v);
    if (current !== null && current >= v) setCurrent(Math.max(0, v - 5));
  };

  if (vehicles && !vehicles.length && !fixedVehicleId) {
    return (
      <Card>
        <Text style={{ color: colors.muted }}>Add a vehicle in the Vehicles tab to see what charging here will cost.</Text>
      </Card>
    );
  }

  const peakInfo = result?.peak || (peak ? { ...peak, startsInPeak: peak.peakNow } : null);
  const timeChips = [
    { label: 'Now', value: null },
    ...(peakInfo ? [
      { label: `Peak · ${hhmm(peakInfo.start)}`, value: hhmm(peakInfo.start) },
      { label: `After peak · ${hhmm(peakInfo.end)}`, value: hhmm(peakInfo.end) },
    ] : []),
    { label: 'Morning · 09:00', value: '09:00' },
  ];

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="calculator" size={18} color={colors.brand} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>Cost calculator</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Know the price before you plug in</Text>
        </View>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
      </View>

      {!fixedVehicleId && vehicles && vehicles.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {vehicles.map((v) => (
            <Chip key={v.id} label={`${v.make} ${v.model}`} icon="car-sport-outline" active={vehicleId === v.id}
              onPress={() => changeVehicle(v.id)} />
          ))}
        </View>
      ) : null}

      {current !== null && target !== null ? (
        <>
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Stepper label="Current battery" value={current} onChange={setCur} min={0} max={95} color={colors.text} />
            <Stepper label="Target battery" value={target} onChange={setTgt} min={5} max={100} color={colors.brand} />
          </View>
          <BatteryBar current={current} target={target} />
        </>
      ) : null}

      {result ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceAlt }}>
          <Ionicons name="battery-charging" size={20} color={colors.brand} />
          <Text style={{ color: colors.textSoft, flex: 1 }}>
            Required energy for {result.vehicle.name}:{' '}
            <Text style={{ color: colors.text, fontWeight: '800' }}>{Number(result.batteryKwh)} kWh</Text>
          </Text>
        </View>
      ) : null}

      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 14 }}>Start charging</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {timeChips.map((c) => (
          <Chip key={c.label} label={c.label} active={start === c.value} onPress={() => setStart(c.value)} />
        ))}
      </View>

      {peakInfo ? (
        <View style={{
          flexDirection: 'row', gap: 8, marginTop: 12, padding: 10, borderRadius: 12,
          backgroundColor: peakInfo.startsInPeak ? colors.amberSoft : colors.successSoft,
        }}>
          <Ionicons name={peakInfo.startsInPeak ? 'sunny' : 'moon'} size={18}
            color={peakInfo.startsInPeak ? colors.amberLight : colors.successText} />
          <Text style={{ color: peakInfo.startsInPeak ? colors.amberLight : colors.successText, flex: 1, fontSize: 13 }}>
            Peak hours {hhmm(peakInfo.start)}–{hhmm(peakInfo.end)}: prices ×{Number(peakInfo.multiplier)}.{' '}
            {peakInfo.startsInPeak ? 'This start time is in peak hours.' : 'Off-peak rate at this start time.'}
          </Text>
        </View>
      ) : (
        <Text style={{ color: colors.faint, fontSize: 12, marginTop: 10 }}>Same price all day at this station.</Text>
      )}

      <Alert>{error}</Alert>

      {result ? result.estimates.map((e) => (
        <EstimateRow key={e.chargerId} e={e}
          cheapest={e.chargerId === result.cheapestChargerId}
          fastest={e.chargerId === result.fastestChargerId && result.fastestChargerId !== result.cheapestChargerId}
          selected={selectedChargerId === e.chargerId}
          onPress={() => onPickCharger?.(e.chargerId)} />
      )) : null}

      {result?.offPeakTip ? (
        <Pressable onPress={() => setStart(hhmm(result.offPeakTip.startTime))}
          style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 12, padding: 12, borderRadius: 12,
            backgroundColor: colors.successSoft, borderWidth: 1, borderColor: '#b7e4c9' }}>
          <Ionicons name="bulb" size={20} color={colors.successText} />
          <Text style={{ color: colors.successText, flex: 1, fontSize: 13 }}>
            Start at {hhmm(result.offPeakTip.startTime)} on {result.offPeakTip.chargerLabel} and pay{' '}
            <Text style={{ fontWeight: '800' }}>{formatPkr(result.offPeakTip.cost)}</Text> — save {formatPkr(result.offPeakTip.savings)}.
          </Text>
          <Text style={{ color: colors.successText, fontWeight: '800', fontSize: 12 }}>Use</Text>
        </Pressable>
      ) : null}

      <Text style={{ color: colors.faint, fontSize: 11, marginTop: 12, lineHeight: 16 }}>
        Estimate includes charging losses (DC 8 %, AC 12 %) and slower DC charging above 80 %. Final price depends on the actual session.
      </Text>
    </Card>
  );
}

function Card({ children }) {
  return (
    <View style={[{ backgroundColor: '#fff', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: colors.border, marginTop: 18 }, shadow]}>
      {children}
    </View>
  );
}
