import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Alert, Badge, Card, Chip, Loading, Screen, Title } from '../../../components/ui';
import { ROLE_LABEL, useAuth } from '../../../context/AuthContext';
import { parseError } from '../../../lib/api';
import { adminApi } from '../../../lib/endpoints';
import { colors } from '../../../lib/theme';

const FILTERS = [['ALL', 'All'], ['DRIVER', 'Drivers'], ['STATION_OWNER', 'Owners'], ['ADMIN', 'Admins']];

/** Minimal user list for admins (full Admin Panel is a later module). */
export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  useFocusEffect(useCallback(() => {
    adminApi.users().then(setUsers).catch((e) => setError(parseError(e).message));
  }, []));

  const toggle = async (u) => {
    try {
      const updated = await adminApi.setEnabled(u.id, !u.enabled);
      setUsers((list) => list.map((x) => (x.id === u.id ? updated : x)));
    } catch (e) {
      setError(parseError(e).message);
    }
  };

  const shown = users?.filter((u) => filter === 'ALL' || u.role === filter) || [];

  return (
    <Screen>
      <Title sub="Tap a status to enable or disable an account.">Users</Title>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
        {FILTERS.map(([v, l]) => <Chip key={v} label={l} active={filter === v} onPress={() => setFilter(v)} />)}
      </ScrollView>
      <Alert>{error}</Alert>
      {users === null ? <Loading /> : shown.map((u) => (
        <Card key={u.id} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{u.fullName}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{u.email}</Text>
              <Text style={{ color: colors.faint, fontSize: 12, marginTop: 2 }}>
                {ROLE_LABEL[u.role]} · {u.emailVerified ? 'Verified' : 'Not verified'} · 2FA {u.mfaEnabled ? 'on' : 'off'}
              </Text>
            </View>
            {u.id === me.id ? <Text style={{ color: colors.faint, fontSize: 12 }}>You</Text> : (
              <Pressable onPress={() => toggle(u)}>
                <Badge label={u.enabled ? 'Active' : 'Disabled'}
                  color={u.enabled ? colors.successText : colors.redLight} bg={u.enabled ? colors.successSoft : colors.redSoft} />
              </Pressable>
            )}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
