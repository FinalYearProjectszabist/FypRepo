import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AuthShell from '../../components/AuthShell';
import GoogleButton from '../../components/GoogleButton';
import { Alert, Button, Field, LinkText, PasswordField } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import { colors } from '../../lib/theme';
import useAuthResult from '../../lib/useAuthResult';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

const ROLES = [
  { value: 'DRIVER', title: 'EV Driver', desc: 'Find and book chargers', icon: 'car-sport' },
  { value: 'STATION_OWNER', title: 'Station Owner', desc: 'List my chargers', icon: 'business' },
];

const schema = {
  role: rules.role,
  fullName: rules.fullName,
  email: rules.email,
  phone: rules.phone,
  password: rules.password,
  confirmPassword: rules.confirm('password'),
  terms: (v) => (v ? null : 'You must accept the terms'),
};

export default function Signup() {
  const form = useForm(
    { role: 'DRIVER', fullName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false }, schema,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { values } = form;
  const handleAuth = useAuthResult();

  // New Google accounts get the role picked above (Driver / Station Owner).
  const onGoogle = async (idToken) => {
    setError('');
    try {
      await handleAuth(await authApi.google({ idToken, role: values.role }));
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      await authApi.signup({
        fullName: values.fullName.trim(), email: values.email.trim(), phone: values.phone.trim(),
        password: values.password, role: values.role,
      });
      router.replace({ pathname: '/verify-email', params: { email: values.email.trim() } });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      form.setErrors(fieldErrors);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      tab="signup"
      title={'Welcome\nto the EV Charge Network'}
      subtitle="Create your account to get started."
      footer={<Text style={{ color: colors.muted }}>Already have an account? <LinkText onPress={() => router.replace('/login')}>Sign in</LinkText></Text>}
    >
      <Alert>{error}</Alert>
      <Text style={{ color: colors.textSoft, fontWeight: '600', marginBottom: 8 }}>I am a…</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        {ROLES.map((r) => {
          const active = values.role === r.value;
          return (
            <Pressable key={r.value} onPress={() => form.set('role')(r.value)}
              style={{
                flex: 1, padding: 12, borderRadius: 14, borderWidth: 1,
                borderColor: active ? colors.brand : colors.border,
                backgroundColor: active ? colors.brandSoft : '#fff',
              }}>
              <Ionicons name={r.icon} size={20} color={active ? colors.accent : colors.muted} />
              <Text style={{ color: colors.text, fontWeight: '700', marginTop: 6 }}>{r.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{r.desc}</Text>
            </Pressable>
          );
        })}
      </View>
      <GoogleButton onIdToken={onGoogle} onError={setError} label="Sign up with Google" />
      <Field label="Full name" autoComplete="name" {...form.field('fullName')} />
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...form.field('email')} />
      <Field label="Mobile number" keyboardType="phone-pad" placeholder="03XXXXXXXXX" {...form.field('phone')} />
      <PasswordField label="Password" showStrength {...form.field('password')} />
      <PasswordField label="Confirm password" {...form.field('confirmPassword')} />
      <Pressable onPress={() => form.set('terms')(!values.terms)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 4 }}>
        <Ionicons name={values.terms ? 'checkbox' : 'square-outline'} size={22} color={values.terms ? colors.brand : colors.muted} />
        <Text style={{ color: colors.textSoft, flex: 1 }}>I agree to the Terms of Service and Privacy Policy</Text>
      </Pressable>
      {form.errors.terms ? <Text style={{ color: colors.redLight, fontSize: 12, marginBottom: 8 }}>{form.errors.terms}</Text> : null}
      <Button title="Create account" onPress={submit} loading={busy} style={{ marginTop: 14 }} />
    </AuthShell>
  );
}
