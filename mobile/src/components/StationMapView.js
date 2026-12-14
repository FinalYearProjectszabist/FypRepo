import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import MapView, { Callout, Circle, Marker } from 'react-native-maps';
import { AVAILABILITY, COMPATIBILITY, formatPkr, PAKISTAN_REGION } from '../lib/stations';
import { colors } from '../lib/theme';

// Google Maps dark style (Android). iOS uses Apple Maps' own dark mode.
const DARK_MAP = [
  { elementType: 'geometry', stylers: [{ color: '#0b1220' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a9bb0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#050a14' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1b2638' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#24344d' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#06243a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

const COMPAT_COLOR = { COMPATIBLE: '#059669', PARTIAL: '#d97706', INCOMPATIBLE: '#dc2626' };

/**
 * Search Results Map View / Map View (Module 2). Pin colour = availability; incompatible stations are grey.
 * Tap a pin, then its bubble, to open the station.
 */
export default function StationMapView({ stations, center, radiusKm, showsUserLocation, onOpen }) {
  const mapRef = useRef(null);

  // Fit the map to the results.
  useEffect(() => {
    const coords = stations.map((s) => ({ latitude: s.latitude, longitude: s.longitude }));
    if (center) coords.push({ latitude: center[0], longitude: center[1] });
    if (coords.length && mapRef.current) {
      mapRef.current.fitToCoordinates(coords, { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true });
    }
  }, [stations, center]);

  return (
    <View style={{ flex: 1, marginHorizontal: 12, marginBottom: 12, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={center
          ? { latitude: center[0], longitude: center[1], latitudeDelta: 0.3, longitudeDelta: 0.3 }
          : PAKISTAN_REGION}
        customMapStyle={DARK_MAP}
        userInterfaceStyle="dark"
        showsUserLocation={showsUserLocation}
      >
        {center && radiusKm ? (
          <Circle center={{ latitude: center[0], longitude: center[1] }} radius={radiusKm * 1000}
            strokeColor="rgba(16,185,129,0.6)" fillColor="rgba(16,185,129,0.06)" />
        ) : null}
        {stations.map((s) => (
          <Marker key={s.id} coordinate={{ latitude: s.latitude, longitude: s.longitude }}
            pinColor={s.compatibility === 'INCOMPATIBLE' ? '#475569' : AVAILABILITY[s.availability].color}
            onCalloutPress={() => onOpen(s)}>
            <Callout>
              <View style={{ width: 220, padding: 4 }}>
                <Text style={{ fontWeight: '700' }}>{s.name}</Text>
                <Text style={{ fontSize: 12, color: '#475569' }}>
                  {AVAILABILITY[s.availability].label} · {s.availableChargers}/{s.totalChargers} free · {Number(s.maxPowerKw)} kW
                </Text>
                {s.compatibility ? (
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COMPAT_COLOR[s.compatibility] }}>
                    {COMPATIBILITY[s.compatibility].label}
                  </Text>
                ) : null}
                <Text style={{ fontSize: 12, color: '#475569' }}>From {formatPkr(s.minPricePerKwh)}/kWh — tap for details</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
      <View style={{ position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 10, backgroundColor: 'rgba(5,10,20,0.85)', padding: 8, borderRadius: 10 }}>
        {Object.entries(AVAILABILITY).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: v.color }} />
            <Text style={{ color: colors.textSoft, fontSize: 11 }}>{v.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
