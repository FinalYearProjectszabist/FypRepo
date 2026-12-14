import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONNECTORS, FACILITIES, SORTS, STATUSES } from '../lib/stations';
import { colors } from '../lib/theme';
import { Button, Chip, SectionLabel, ToggleRow } from './ui';

const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Section({ title, children }) {
  return (
    <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <SectionLabel>{title}</SectionLabel>
      {children}
    </View>
  );
}

const Wrap = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

/** Full-screen filter sheet: compatibility (Module 3), connector, availability/status, speed, price, rating, facilities, sort. */
export default function FiltersSheet({
  visible, onClose, filters, set, onReset, vehicles, vehicleId, setVehicleId, hasRadius, total,
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bgSoft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={colors.text} /></Pressable>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Filters</Text>
          <Pressable onPress={onReset} hitSlop={10}><Text style={{ color: colors.muted, fontWeight: '600' }}>Reset</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
          {vehicles.length > 0 ? (
            <Section title="Compatibility — charging for">
              <Wrap>
                <Chip label="No vehicle" active={!vehicleId} onPress={() => setVehicleId(null)} />
                {vehicles.map((v) => (
                  <Chip key={v.id} icon="car-sport" label={`${v.make} ${v.model}`} active={vehicleId === v.id}
                    onPress={() => setVehicleId(v.id)} />
                ))}
              </Wrap>
              {vehicleId ? (
                <View style={{ marginTop: 10 }}>
                  <ToggleRow label="Hide incompatible stations" hint="Only show chargers that fit your car"
                    value={filters.hideIncompatible} onValueChange={(v) => set({ hideIncompatible: v })} />
                </View>
              ) : null}
            </Section>
          ) : null}

          <Section title="Sort by">
            <Wrap>
              {SORTS.filter((s) => hasRadius || s.value !== 'DISTANCE').map((s) => (
                <Chip key={s.value} label={s.label} active={filters.sort === s.value} onPress={() => set({ sort: s.value })} />
              ))}
            </Wrap>
          </Section>

          <Section title="Connector">
            <Wrap>
              {CONNECTORS.map((c) => (
                <Chip key={c.value} label={`${c.label} · ${c.hint}`} active={filters.connectors.includes(c.value)}
                  onPress={() => set({ connectors: toggleIn(filters.connectors, c.value) })} />
              ))}
            </Wrap>
          </Section>

          <Section title="Availability & status">
            <ToggleRow label="Available now" hint="A matching charger is free" value={filters.availableOnly}
              onValueChange={(v) => set({ availableOnly: v })} />
            <ToggleRow label="Open now" value={filters.openNow} onValueChange={(v) => set({ openNow: v })} />
            <View style={{ marginTop: 8 }}>
              <Wrap>
                {STATUSES.map((s) => (
                  <Chip key={s.value} label={s.label} active={filters.statuses.includes(s.value)}
                    onPress={() => set({ statuses: toggleIn(filters.statuses, s.value) })} />
                ))}
              </Wrap>
              <Text style={{ color: colors.faint, fontSize: 12, marginTop: 6 }}>No status selected = show all.</Text>
            </View>
          </Section>

          <Section title="Charging speed">
            <Wrap>
              {[0, 22, 50, 120].map((kw) => (
                <Chip key={kw} label={kw === 0 ? 'Any' : `${kw}+ kW`} active={filters.minPowerKw === kw}
                  onPress={() => set({ minPowerKw: kw })} />
              ))}
            </Wrap>
          </Section>

          <Section title="Max price (Rs / kWh)">
            <Wrap>
              {[150, 100, 80, 60].map((p) => (
                <Chip key={p} label={p >= 150 ? 'Any' : `Up to Rs ${p}`} active={filters.maxPrice === p}
                  onPress={() => set({ maxPrice: p })} />
              ))}
            </Wrap>
          </Section>

          <Section title="Rating">
            <Wrap>
              {[0, 3, 4, 4.5].map((r) => (
                <Chip key={r} label={r === 0 ? 'Any' : `${r}+ ★`} active={filters.minRating === r}
                  onPress={() => set({ minRating: r })} />
              ))}
            </Wrap>
          </Section>

          <Section title="Facilities">
            <Wrap>
              {FACILITIES.map((f) => (
                <Chip key={f.value} label={f.label} active={filters.facilities.includes(f.value)}
                  onPress={() => set({ facilities: toggleIn(filters.facilities, f.value) })} />
              ))}
            </Wrap>
          </Section>
        </ScrollView>
        <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Button title={`Show ${total ?? ''} results`} onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
