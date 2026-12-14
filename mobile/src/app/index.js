import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { Loading } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors } from '../lib/theme';

/** Entry: send the user to the app or to sign in. */
export default function Index() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}><Loading /></View>;
  if (!user) return <Redirect href="/login" />;
  return <Redirect href={user.role === 'ADMIN' ? '/users' : '/home'} />;
}
