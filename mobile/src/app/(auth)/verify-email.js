import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import AuthShell from '../../components/AuthShell';
import { Alert, Button, Field, LinkText } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

export default function VerifyEmail() {
  const params = useLocalSearchParams();
  const form = useForm({ email: String(params.email || ''), code: '' }, { email: rules.email, code: rules.otp });
  const [error, setError] = useState('');
  const [info, setInfo] = useState(params.resent ? 'Your email is not verified yet. We sent you a new code.' : '');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      await authApi.verifyEmail({ email: form.values.email.trim(), code: form.values.code.trim() });
      router.replace({ pathname: '/login', params: { verified: '1' } });
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    if (rules.email(form.values.email)) { setError('Enter your email first'); return; }
    try {
      setInfo((await authApi.resendVerification(form.values.email.trim())).message);
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <AuthShell title="Verify your email" subtitle="Enter the 6-digit code we sent to your email address."
      footer={<LinkText onPress={() => router.replace('/login')}>Back to sign in</LinkText>}>
      <Alert type="info">{info}</Alert>
      <Alert>{error}</Alert>
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" {...form.field('email')} />
      <Field label="Verification code" keyboardType="number-pad" maxLength={6} placeholder="123456"
        textContentType="oneTimeCode" {...form.field('code')} />
      <Button title="Verify email" onPress={submit} loading={busy} />
      <Button title="Didn't get a code? Resend" variant="ghost" onPress={resend} style={{ marginTop: 6 }} />
    </AuthShell>
  );
}
