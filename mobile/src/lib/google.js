import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Google Sign-In (Module 1 — Social Media Sign-in).
 *
 * Uses the same *Web* OAuth client ID as the web app, so the ID token's audience is the one the
 * backend already checks (GOOGLE_CLIENT_ID). Google also needs an *Android* OAuth client with this
 * app's package name + SHA-1 in the same Google Cloud project — see mobile/README.md.
 *
 * The native Google SDK is not part of Expo Go, so this works only in the installed app
 * (development build / APK made with EAS).
 */
export const GOOGLE_WEB_CLIENT_ID = Constants.expoConfig?.extra?.googleWebClientId || '';

export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** True when the native Google SDK can actually run here. */
export const googleSignInAvailable = Platform.OS === 'android' && !isExpoGo && !!GOOGLE_WEB_CLIENT_ID;

let configured = false;

function sdk() {
  // Required lazily: in Expo Go the native module does not exist and importing it would crash.
  return require('@react-native-google-signin/google-signin');
}

/** Opens Google's account picker. Returns the ID token, or null if the user cancelled. */
export async function getGoogleIdToken() {
  const { GoogleSignin, isSuccessResponse } = sdk();
  if (!configured) {
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    configured = true;
  }
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return null;
  if (!res.data.idToken) throw new Error('Google did not return an ID token. Check the Web client ID.');
  return res.data.idToken;
}

/** Forget the Google account so the picker shows again next time. */
export async function googleSignOut() {
  if (!googleSignInAvailable) return;
  try {
    await sdk().GoogleSignin.signOut();
  } catch {
    // not signed in with Google — nothing to do
  }
}

/** Human readable message for a Google sign-in failure. */
export function googleErrorMessage(err) {
  const { isErrorWithCode, statusCodes } = sdk();
  if (isErrorWithCode(err)) {
    if (err.code === statusCodes.IN_PROGRESS) return 'Google sign-in is already in progress';
    if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'Google Play Services is not available on this phone';
    if (err.code === 'DEVELOPER_ERROR' || String(err.message).includes('DEVELOPER_ERROR')) {
      return 'Google sign-in is not set up for this app build (check the Android OAuth client: package name + SHA-1).';
    }
  }
  return err?.message || 'Google sign-in failed';
}
