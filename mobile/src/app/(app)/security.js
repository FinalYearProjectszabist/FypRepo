import { useState } from 'react';
import { Text } from 'react-native';
import { Alert, Badge, Button, Card, Field, Screen } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { parseError } from '../../lib/api';
import { profileApi } from '../../lib/endpoints';
import { colors } from '../../lib/theme';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

/** Two-Way Verification by email: send code → confirm code → setting changed. */
export default function Security() {
  const { user, setUser } = useAuth();
  const [codeSent, setCodeSent] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const form = useForm({ code: '' }, { code: rules.otp });
  const turningOn = !user.mfaEnabled;

  const sendCode = async () => {
    setMsg(null);
    setBusy(true);
    try {
      const res = await profileApi.mfaSendCode();
      setCodeSent(true);
      setMsg({ type: 'info', text: `${res.message} (${user.email})` });
    } catch (e) {
      setMsg({ type: 'error', text: parseError(e).message });
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setMsg(null);
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      const code = form.values.code.trim();
      const updated = turningOn ? await profileApi.mfaEnable(code) : await profileApi.mfaDisable(code);
      setUser(updated);
      setCodeSent(false);
      form.setValues({ code: '' });
      setMsg({ type: 'success', text: updated.mfaEnabled ? 'Two-step verification is now ON.' : 'Two-step verification turned off.' });
    } catch (err) {
      setMsg({ type: 'error', text: parseError(err).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={[]}>
      <Card>
        <Badge label={user.mfaEnabled ? 'Enabled' : 'Disabled'}
          color={user.mfaEnabled ? colors.successText : colors.amberLight} bg={user.mfaEnabled ? colors.successSoft : colors.amberSoft} />
        <Text style={{ color: colors.muted, marginTop: 10, marginBottom: 16, lineHeight: 20 }}>
          After your password, sign-in will also ask for a 6-digit code that we email to{' '}
          <Text style={{ color: colors.text, fontWeight: '700' }}>{user.email}</Text>.
        </Text>
        <Alert type={msg?.type}>{msg?.text}</Alert>
        {!codeSent ? (
          <Button title={turningOn ? 'Turn on two-step verification' : 'Turn off two-step verification'}
            variant={turningOn ? 'primary' : 'danger'} onPress={sendCode} loading={busy} />
        ) : (
          <>
            <Field label="6-digit code from your email" keyboardType="number-pad" maxLength={6} placeholder="123456"
              {...form.field('code')} />
            <Button title={turningOn ? 'Verify & turn on' : 'Verify & turn off'} variant={turningOn ? 'primary' : 'danger'}
              onPress={submit} loading={busy} />
            <Button title="Resend code" variant="ghost" onPress={sendCode} style={{ marginTop: 6 }} />
          </>
        )}
      </Card>
    </Screen>
  );
}
