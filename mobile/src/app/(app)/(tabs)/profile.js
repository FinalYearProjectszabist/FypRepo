import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert, Button, Card, Field, PasswordField, Screen, SectionLabel, Title } from '../../../components/ui';
import { ROLE_LABEL, useAuth } from '../../../context/AuthContext';
import { parseError } from '../../../lib/api';
import { profileApi } from '../../../lib/endpoints';
import { colors } from '../../../lib/theme';
import useForm from '../../../lib/useForm';
import { rules } from '../../../lib/validation';

const toLocalPhone = (phone) => (phone?.startsWith('+92') ? `0${phone.slice(3)}` : phone || '');

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const hasPassword = user.provider === 'LOCAL';
  const profile = useForm({ fullName: user.fullName, phone: toLocalPhone(user.phone) }, { fullName: rules.fullName, phone: rules.phone });
  const pwd = useForm({ currentPassword: '', newPassword: '', confirmPassword: '' }, {
    ...(hasPassword ? { currentPassword: rules.loginPassword } : {}),
    newPassword: rules.password,
    confirmPassword: rules.confirm('newPassword'),
  });
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState('');

  const saveProfile = async () => {
    setMsg({});
    if (!profile.validateAll()) return;
    setBusy('profile');
    try {
      setUser(await profileApi.update({ fullName: profile.values.fullName.trim(), phone: profile.values.phone.trim() }));
      setMsg({ profile: { type: 'success', text: 'Profile updated' } });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      profile.setErrors(fieldErrors);
      setMsg({ profile: { type: 'error', text: message } });
    } finally {
      setBusy('');
    }
  };

  const savePassword = async () => {
    setMsg({});
    if (!pwd.validateAll()) return;
    setBusy('password');
    try {
      await profileApi.changePassword({ currentPassword: pwd.values.currentPassword || null, newPassword: pwd.values.newPassword });
      pwd.setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMsg({ password: { type: 'success', text: 'Password changed' } });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      pwd.setErrors(fieldErrors);
      setMsg({ password: { type: 'error', text: message } });
    } finally {
      setBusy('');
    }
  };

  const initials = user.fullName.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

  return (
    <Screen>
      <Title>Profile</Title>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>{user.fullName}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{user.email}</Text>
          <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '600', marginTop: 2 }}>{ROLE_LABEL[user.role]}</Text>
        </View>
      </Card>

      <Pressable onPress={() => router.push('/security')}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Two-step verification</Text>
            <Text style={{ color: user.mfaEnabled ? colors.successText : colors.amberLight, fontSize: 12 }}>
              {user.mfaEnabled ? 'Enabled' : 'Disabled'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Card>
      </Pressable>

      <Card style={{ marginBottom: 16 }}>
        <SectionLabel>Personal details</SectionLabel>
        <Alert type={msg.profile?.type}>{msg.profile?.text}</Alert>
        <Field label="Full name" {...profile.field('fullName')} />
        <Field label="Mobile number" keyboardType="phone-pad" hint="Stored encrypted (AES-256)" {...profile.field('phone')} />
        <Button title="Save changes" onPress={saveProfile} loading={busy === 'profile'} />
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <SectionLabel>{hasPassword ? 'Change password' : 'Set a password'}</SectionLabel>
        <Alert type={msg.password?.type}>{msg.password?.text}</Alert>
        {hasPassword ? <PasswordField label="Current password" {...pwd.field('currentPassword')} /> : null}
        <PasswordField label="New password" showStrength {...pwd.field('newPassword')} />
        <PasswordField label="Confirm new password" {...pwd.field('confirmPassword')} />
        <Button title="Update password" onPress={savePassword} loading={busy === 'password'} />
      </Card>

      <Button title="Sign out" icon="log-out-outline" variant="secondary" onPress={async () => { await logout(); router.replace('/login'); }} />
    </Screen>
  );
}
