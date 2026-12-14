import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import AuthShell from '../../components/AuthShell';
import { Alert, Button, Field, LinkText, PasswordField } from '../../components/ui';
import { parseError } from '../../lib/api';
import { authApi } from '../../lib/endpoints';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

const schema = { email: rules.email, code: rules.otp, newPassword: rules.password, confirmPassword: rules.confirm('newPassword') };

export default function ResetPassword() {
  const params = useLocalSearchParams();
  const form = useForm({ email: String(params.email || ''), code: '', newPassword: '', confirmPassword: '' }, schema);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!form.validateAll()) return;
    setBusy(true);
    try {
      await authApi.resetPassword({
        email: form.values.email.trim(), code: form.values.code.trim(), newPassword: form.values.newPassword,
      });
      router.replace({ pathname: '/login', params: { reset: '1' } });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      form.setErrors(fieldErrors);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Set a new password" subtitle="If an account exists for this email, a reset code is on its way."
      footer={<LinkText onPress={() => router.replace('/forgot-password')}>Send a new code</LinkText>}>
      <Alert>{error}</Alert>
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" {...form.field('email')} />
      <Field label="Reset code" keyboardType="number-pad" maxLength={6} placeholder="123456" {...form.field('code')} />
      <PasswordField label="New password" showStrength {...form.field('newPassword')} />
      <PasswordField label="Confirm new password" {...form.field('confirmPassword')} />
      <Button title="Update password" onPress={submit} loading={busy} />
    </AuthShell>
  );
}
