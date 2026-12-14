import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';

/** Handles an AuthResponse: finish login, or go to the 2-step verification screen. */
export default function useAuthResult() {
  const { completeLogin } = useAuth();
  return async (auth) => {
    if (auth.mfaRequired) {
      router.push({ pathname: '/mfa', params: { mfaToken: auth.mfaToken, maskedEmail: auth.maskedEmail || '' } });
      return;
    }
    await completeLogin(auth);
    router.replace('/');
  };
}
