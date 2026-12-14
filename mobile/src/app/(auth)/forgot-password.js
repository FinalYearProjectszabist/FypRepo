import { router } from 'expo-router';
import { useState } from 'react';
import AuthShell from '../../components/AuthShell';
import { Alert, Button, Field, LinkText } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

export default function ForgotPassword() {
  const form = useForm({ email: '' }, { email: rules.email });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      await authApi.forgotPassword(form.values.email.trim());
      router.replace({ pathname: '/reset-password', params: { email: form.values.email.trim() } });
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Recover password" subtitle="Enter your account email and we'll send you a 6-digit reset code."
      footer={<LinkText onPress={() => router.back()}>Back to sign in</LinkText>}>
      <Alert>{error}</Alert>
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...form.field('email')} />
      <Button title="Send reset code" onPress={submit} loading={busy} />
    </AuthShell>
  );
}
