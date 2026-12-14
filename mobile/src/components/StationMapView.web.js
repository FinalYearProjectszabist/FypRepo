import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { colors } from '../lib/theme';

/** react-native-maps is native-only; in a browser preview show a note instead of the map. */
export default function StationMapView({ stations }) {
  return (
    <View style={{ flex: 1, margin: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Ionicons name="map" size={36} color={colors.muted} />
      <Text style={{ color: colors.text, fontWeight: '700', marginTop: 10 }}>Map opens in the phone app</Text>
      <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>
        {stations.length} stations found. Open the app in Expo Go to see them on the map.
      </Text>
    </View>
  );
}
