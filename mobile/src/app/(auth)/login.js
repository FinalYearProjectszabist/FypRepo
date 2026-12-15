import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import AuthShell from '../../components/AuthShell';
import GoogleButton from '../../components/GoogleButton';
import { Alert, Button, Field, LinkText, PasswordField } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import { colors } from '../../lib/theme';
import useAuthResult from '../../lib/useAuthResult';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

export default function Login() {
  const params = useLocalSearchParams();
  const form = useForm({ email: '', password: '' }, { email: rules.email, password: rules.loginPassword });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const handleAuth = useAuthResult();

  const notice = params.verified ? 'Email verified. You can sign in now.'
    : params.reset ? 'Password updated. Sign in with your new password.' : '';

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    const email = form.values.email.trim();
    try {
      await handleAuth(await authApi.login({ email, password: form.values.password }));
    } catch (err) {
      const { message, code, fieldErrors } = parseError(err);
      if (code === 'EMAIL_NOT_VERIFIED') {
        await authApi.resendVerification(email).catch(() => {});
        router.push({ pathname: '/verify-email', params: { email, resent: '1' } });
        return;
      }
      form.setErrors(fieldErrors);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async (idToken) => {
    setError('');
    try {
      await handleAuth(await authApi.google({ idToken }));
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <AuthShell
      tab="signin"
      title={'Welcome\nto the EV Charge Network'}
      subtitle="Sign in to find, compare and book chargers."
      footer={<Text style={{ color: colors.muted }}>New here? <LinkText onPress={() => router.replace('/signup')}>Create an account</LinkText></Text>}
    >
      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>
      <GoogleButton onIdToken={onGoogle} onError={setError} label="Sign in with Google" />
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com"
        {...form.field('email')} />
      <PasswordField label="Password" autoComplete="password" {...form.field('password')} />
      <View style={{ alignItems: 'flex-end', marginBottom: 16, marginTop: -4 }}>
        <LinkText onPress={() => router.push('/forgot-password')}>Forgot password?</LinkText>
      </View>
      <Button title="Sign in" onPress={submit} loading={busy} />
    </AuthShell>
  );
}
