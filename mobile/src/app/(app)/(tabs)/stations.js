import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import FiltersSheet from '../../../components/FiltersSheet';
import StationMapView from '../../../components/StationMapView';
import StationCard from '../../../components/StationCard';
import { Alert, Button, Card, Chip, Loading, Screen } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { parseError } from '../../../lib/api';
import { stationApi, vehicleApi } from '../../../lib/endpoints';
import { AREAS, CATEGORIES, SORTS } from '../../../lib/stations';
import { colors } from '../../../lib/theme';

const DEFAULT_FILTERS = {
  q: '', category: null, connectors: [], minPowerKw: 0, maxPrice: 150, availableOnly: false, openNow: false,
  statuses: [], minRating: 0, facilities: [], sort: 'DISTANCE', radiusKm: 25, hideIncompatible: true,
};

/** Module 2 — Station Discovery, with Module 3 compatibility when a vehicle is selected. */
export default function Stations() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('Islamabad');
  const [gps, setGps] = useState(null); // [lat, lng]
  const [locating, setLocating] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('list');
  const [showFilters, setShowFilters] = useState(false);

  const set = useCallback((patch) => setFilters((f) => ({ ...f, ...patch })), []);

  const center = useMemo(() => {
    if (area === 'near') return gps;
    const a = AREAS.find((x) => x.value === area);
    return a?.lat ? [a.lat, a.lng] : null;
  }, [area, gps]);
  const hasRadius = !!center;
  const sort = !hasRadius && filters.sort === 'DISTANCE' ? 'RATING' : filters.sort;

  // Drivers: the Compatibility Engine uses the primary vehicle by default. Refresh when the tab opens.
  useFocusEffect(useCallback(() => {
    if (user.role !== 'DRIVER') return;
    vehicleApi.list().then((list) => {
      setVehicles(list);
      setVehicleId((cur) => (cur && list.some((v) => v.id === cur) ? cur : list.find((v) => v.primaryVehicle)?.id ?? null));
    }).catch(() => {});
  }, [user.role]));

  const locate = useCallback(async (silent) => {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        if (!silent) setError('Location permission denied. Choose a city instead.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setGps([pos.coords.latitude, pos.coords.longitude]);
      setArea('near');
    } catch {
      if (!silent) setError('Could not get your location. Choose a city instead.');
    } finally {
      setLocating(false);
    }
  }, []);

  // Try GPS once, silently; Islamabad stays the default if it is refused.
  useEffect(() => { locate(true); }, [locate]);

  // Debounce free-text search.
  useEffect(() => {
    const t = setTimeout(() => set({ q: query }), 350);
    return () => clearTimeout(t);
  }, [query, set]);

  const search = useCallback(async (signal) => {
    setLoading(true);
    try {
      const res = await stationApi.search({
        q: filters.q.trim(),
        lat: center?.[0],
        lng: center?.[1],
        radiusKm: hasRadius ? filters.radiusKm : undefined,
        category: filters.category,
        connectors: filters.connectors,
        minPowerKw: filters.minPowerKw || undefined,
        maxPrice: filters.maxPrice < 150 ? filters.maxPrice : undefined,
        availableOnly: filters.availableOnly,
        openNow: filters.openNow,
        statuses: filters.statuses,
        minRating: filters.minRating || undefined,
        facilities: filters.facilities,
        sort,
        vehicleId,
        hideIncompatible: vehicleId ? String(filters.hideIncompatible) : undefined,
      }, signal);
      setData(res);
      setError('');
    } catch (e) {
      if (e.name !== 'CanceledError') setError(parseError(e).message);
    } finally {
      setLoading(false);
    }
  }, [filters, center, hasRadius, sort, vehicleId]);

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(() => search(controller.signal), 150);
    return () => { clearTimeout(t); controller.abort(); };
  }, [search]);

  const results = data?.results || [];

  const activeCount = filters.connectors.length + filters.statuses.length + filters.facilities.length
    + (filters.availableOnly ? 1 : 0) + (filters.openNow ? 1 : 0) + (filters.minPowerKw ? 1 : 0)
    + (filters.maxPrice < 150 ? 1 : 0) + (filters.minRating ? 1 : 0);

  const reset = () => {
    setFilters({ ...DEFAULT_FILTERS, q: filters.q });
    setVehicleId(vehicles.find((v) => v.primaryVehicle)?.id ?? null);
  };

  const openStation = (s) => router.push({
    pathname: '/station/[id]',
    params: { id: String(s.id), lat: center ? String(center[0]) : '', lng: center ? String(center[1]) : '', vehicleId: vehicleId ? String(vehicleId) : '' },
  });

  const header = (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <View>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Find chargers</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>Public, business and home chargers</Text>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 3, borderWidth: 1, borderColor: colors.border }}>
          {[['list', 'list'], ['map', 'map']].map(([v, icon]) => (
            <Pressable key={v} onPress={() => setView(v)}
              style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, backgroundColor: view === v ? colors.brand : 'transparent' }}>
              <Ionicons name={icon} size={18} color={view === v ? colors.bg : colors.textSoft} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, marginBottom: 12 }}>
        <Ionicons name="search" size={18} color={colors.faint} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search by station, area or city…" placeholderTextColor={colors.faint}
          style={{ flex: 1, color: colors.text, paddingVertical: 11, paddingHorizontal: 10, fontSize: 15 }} returnKeyType="search" />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={colors.faint} /></Pressable> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        <Chip icon={locating ? undefined : 'locate'} label={locating ? 'Locating…' : 'Near me'} active={area === 'near'} onPress={() => locate(false)} />
        {AREAS.filter((a) => a.value !== 'near').map((a) => (
          <Chip key={a.value} label={a.label} active={area === a.value} onPress={() => setArea(a.value)} />
        ))}
      </ScrollView>

      {hasRadius ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10, alignItems: 'center' }}>
          <Text style={{ color: colors.muted, fontSize: 13 }}>Within</Text>
          {[5, 10, 25, 50, 100].map((r) => (
            <Chip key={r} label={`${r} km`} active={filters.radiusKm === r} onPress={() => set({ radiusKm: r })} />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
        {CATEGORIES.map((c) => (
          <Chip key={c.label} icon={c.icon} label={c.label} active={filters.category === c.value} onPress={() => set({ category: c.value })} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <Button title={activeCount ? `Filters (${activeCount})` : 'Filters'} icon="options" variant="secondary" small
          onPress={() => setShowFilters(true)} style={{ flex: 1 }} />
        <Button title={SORTS.find((s) => s.value === sort)?.label} icon="swap-vertical" variant="secondary" small
          onPress={() => setShowFilters(true)} style={{ flex: 1 }} />
      </View>

      {data?.vehicle ? (
        <Pressable onPress={() => setShowFilters(true)} style={{
          flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, marginBottom: 12,
          backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)',
        }}>
          <Ionicons name="car-sport" size={18} color={colors.brandLight} />
          <Text style={{ color: colors.brandLight, flex: 1, fontSize: 13 }}>
            {filters.hideIncompatible ? 'Showing chargers that fit ' : 'Checking compatibility for '}
            <Text style={{ fontWeight: '800' }}>{data.vehicle.name}</Text>
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.brandLight} />
        </Pressable>
      ) : null}

      <Alert>{error}</Alert>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          {data ? <><Text style={{ color: colors.text, fontWeight: '700' }}>{data.total}</Text> {data.total === 1 ? 'station' : 'stations'} found</> : 'Searching…'}
          {data && hasRadius ? ` within ${filters.radiusKm} km of ${area === 'near' ? 'you' : area}` : ''}
        </Text>
        {loading && data ? <ActivityIndicator size="small" color={colors.brand} /> : null}
      </View>
    </View>
  );

  const empty = data && results.length === 0 ? (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Ionicons name="flash-off" size={28} color={colors.muted} />
      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, marginTop: 8 }}>No chargers match</Text>
      <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>Try a bigger radius or fewer filters.</Text>
      {activeCount > 0 ? <Button title="Clear filters" variant="secondary" small onPress={reset} style={{ marginTop: 12 }} /> : null}
    </Card>
  ) : null;

  return (
    <Screen scroll={false}>
      {view === 'list' ? (
        <FlatList
          data={results}
          keyExtractor={(s) => String(s.id)}
          renderItem={({ item }) => <StationCard station={item} onPress={() => openStation(item)} />}
          ListHeaderComponent={header}
          ListEmptyComponent={!data ? <Loading /> : empty}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          refreshing={false}
          onRefresh={() => search()}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView style={{ flexGrow: 0, maxHeight: '48%' }} contentContainerStyle={{ padding: 20, paddingBottom: 0 }}
            keyboardShouldPersistTaps="handled">
            {header}
          </ScrollView>
          <StationMapView
            stations={results}
            center={center}
            radiusKm={hasRadius ? filters.radiusKm : null}
            showsUserLocation={area === 'near'}
            onOpen={openStation}
          />
        </View>
      )}

      <FiltersSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        filters={{ ...filters, sort }}
        set={set}
        onReset={reset}
        vehicles={vehicles}
        vehicleId={vehicleId}
        setVehicleId={setVehicleId}
        hasRadius={hasRadius}
        total={data?.total}
      />
    </Screen>
  );
}
