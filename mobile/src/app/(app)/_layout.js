import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';
import { Loading } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../lib/theme';

/** Everything after sign-in. */
export default function AppLayout() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Loading /></View>;
  if (!user) return <Redirect href="/login" />;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: colors.brand,
        headerShadowVisible: true,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="station/[id]" options={{ title: 'Station details' }} />
      <Stack.Screen name="book" options={{ title: 'Book a slot' }} />
      <Stack.Screen name="booking/[id]" options={{ title: 'Booking' }} />
      <Stack.Screen name="vehicle-form" options={{ title: 'Vehicle' }} />
      <Stack.Screen name="host-profile" options={{ title: 'Host registration' }} />
      <Stack.Screen name="listing-form" options={{ title: 'Listing' }} />
      <Stack.Screen name="listing/[id]" options={{ title: 'Calendar & listing' }} />
      <Stack.Screen name="host-reviews" options={{ title: 'Ratings & reviews' }} />
      <Stack.Screen name="security" options={{ title: 'Two-step verification' }} />
    </Stack>
  );
}
