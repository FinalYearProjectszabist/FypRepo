import { Ionicons } from '@expo/vector-icons';
import Tabs from 'expo-router/tabs';
import { useAuth } from '../../../context/AuthContext';
import { colors } from '../../../lib/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

/** Bottom tabs. Drivers get Bookings and Vehicles, owners get My Chargers, admins get Users and Verify. */
export default function TabsLayout() {
  const { user } = useAuth();
  const isDriver = user?.role === 'DRIVER';
  const isAdmin = user?.role === 'ADMIN';
  const isOwner = user?.role === 'STATION_OWNER';
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home'), href: isAdmin ? null : undefined }} />
      <Tabs.Screen name="users" options={{ title: 'Users', tabBarIcon: icon('people'), href: isAdmin ? undefined : null }} />
      <Tabs.Screen name="verify" options={{ title: 'Verify', tabBarIcon: icon('shield-checkmark'), href: isAdmin ? undefined : null }} />
      <Tabs.Screen name="host" options={{ title: 'My Chargers', tabBarIcon: icon('flash'), href: isOwner ? undefined : null }} />
      <Tabs.Screen name="stations" options={{ title: 'Find Chargers', tabBarIcon: icon('map') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: icon('calendar'), href: isDriver ? undefined : null }} />
      <Tabs.Screen name="vehicles" options={{ title: 'Vehicles', tabBarIcon: icon('car-sport'), href: isDriver ? undefined : null }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
