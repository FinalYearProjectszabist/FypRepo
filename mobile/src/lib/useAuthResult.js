import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';

/**
 * Handles an AuthResponse: finish login, or go to the 2-step verification screen.
 *
 * After a successful login we do NOT navigate here. Navigating right after setUser() races the
 * state update: the next screen still sees user = null and bounces back to /login. Instead the
 * (auth) layout redirects into the app as soon as the signed-in user is actually in context.
 */
export default function useAuthResult() {
  const { completeLogin } = useAuth();
  return async (auth) => {
    if (auth.mfaRequired) {
      router.push({ pathname: '/mfa', params: { mfaToken: auth.mfaToken, maskedEmail: auth.maskedEmail || '' } });
      return;
    }
    await completeLogin(auth);
  };
}
