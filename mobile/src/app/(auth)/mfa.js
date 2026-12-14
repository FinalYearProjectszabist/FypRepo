import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import AuthShell from '../../components/AuthShell';
import { Alert, Button, Field, LinkText } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import useAuthResult from '../../lib/useAuthResult';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

/** Second step of Two-Way Verification: 6-digit code sent to the user's email. */
export default function Mfa() {
  const { mfaToken, maskedEmail } = useLocalSearchParams();
  const form = useForm({ code: '' }, { code: rules.otp });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const handleAuth = useAuthResult();

  if (!mfaToken) return <Redirect href="/login" />;

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      await handleAuth(await authApi.loginMfa({ mfaToken, code: form.values.code.trim() }));
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    try {
      setInfo((await authApi.resendMfa(mfaToken)).message);
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <AuthShell title="Two-step verification"
      subtitle={`We sent a 6-digit code to ${maskedEmail || 'your email'}. Enter it to finish signing in.`}
      footer={<LinkText onPress={() => router.replace('/login')}>Use a different account</LinkText>}>
      <Alert type="info">{info}</Alert>
      <Alert>{error}</Alert>
      <Field label="Verification code" keyboardType="number-pad" maxLength={6} placeholder="123456" autoFocus
        textContentType="oneTimeCode" {...form.field('code')} />
      <Button title="Verify" onPress={submit} loading={busy} />
      <Button title="Didn't get a code? Resend" variant="ghost" onPress={resend} style={{ marginTop: 6 }} />
    </AuthShell>
  );
}
