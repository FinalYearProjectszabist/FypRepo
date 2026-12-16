import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import {
  AVAILABILITY, CATEGORY_LABEL, COMPATIBILITY, CONNECTOR_LABEL, distanceLabel, FACILITY_LABEL, formatPkr,
} from '../lib/stations';
import { colors } from '../lib/theme';
import { Badge, Card, Stars } from './ui';

/** One search result (Module 2) with its compatibility badge (Module 3). */
export default function StationCard({ station: s, onPress }) {
  const a = AVAILABILITY[s.availability];
  const compat = s.compatibility ? COMPATIBILITY[s.compatibility] : null;
  const incompatible = s.compatibility === 'INCOMPATIBLE';
  return (
    <Card onPress={onPress} style={[{ marginBottom: 12 }, incompatible && { opacity: 0.55 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
            {CATEGORY_LABEL[s.category].toUpperCase()}
            {s.distanceKm !== null ? <Text style={{ color: colors.accent }}>{'  ·  '}{distanceLabel(s.distanceKm)}</Text> : null}
          </Text>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 3 }} numberOfLines={1}>{s.name}</Text>
          {s.badge && s.category !== 'PUBLIC' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
              <Ionicons name="shield-checkmark" size={12} color={colors.successText} />
              <Text style={{ color: colors.successText, fontSize: 11, fontWeight: '700' }}>{s.badge}</Text>
            </View>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 1 }} numberOfLines={1}>{s.address}, {s.city}</Text>
        </View>
        <Badge label={a.label} color={a.text} bg={a.bg} />
      </View>

      {compat ? (
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingHorizontal: 10, paddingVertical: 7,
          borderRadius: 10, backgroundColor: compat.bg,
        }}>
          <Ionicons name={compat.icon} size={15} color={compat.color} />
          <Text style={{ color: compat.color, fontWeight: '700', fontSize: 13 }}>{compat.label}</Text>
          {s.compatibility === 'PARTIAL' ? (
            <Text style={{ color: compat.color, fontSize: 12, opacity: 0.85 }}>· {s.compatibleChargers} fit</Text>
          ) : null}
          {s.effectiveMaxPowerKw ? (
            <Text style={{ color: compat.color, fontSize: 12, marginLeft: 'auto' }}>
              Your car: <Text style={{ fontWeight: '700' }}>{Number(s.effectiveMaxPowerKw)} kW</Text>
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Stars value={Number(s.rating)} />
          <Text style={{ color: colors.textSoft, fontSize: 13 }}>{Number(s.rating).toFixed(1)}</Text>
          <Text style={{ color: colors.faint, fontSize: 12 }}>({s.reviewCount})</Text>
        </View>
        <Text style={{ color: colors.textSoft, fontSize: 13 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{s.availableChargers}</Text>/{s.totalChargers} free
        </Text>
        <Text style={{ color: colors.textSoft, fontSize: 13 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{Number(s.maxPowerKw)} kW</Text> max
        </Text>
        <Text style={{ color: colors.textSoft, fontSize: 13 }}>
          from <Text style={{ color: colors.text, fontWeight: '700' }}>{formatPkr(s.minPricePerKwh)}</Text>/kWh
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {s.connectors.map((c) => (
          <View key={c} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.cyanSoft }}>
            <Text style={{ color: colors.brand, fontSize: 12, fontWeight: '700' }}>{CONNECTOR_LABEL[c]}</Text>
          </View>
        ))}
        {s.facilities.slice(0, 3).map((f) => (
          <View key={f} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.slateSoft }}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{FACILITY_LABEL[f]}</Text>
          </View>
        ))}
        {s.facilities.length > 3 ? <Text style={{ color: colors.faint, fontSize: 12, alignSelf: 'center' }}>+{s.facilities.length - 3}</Text> : null}
      </View>
    </Card>
  );
}
