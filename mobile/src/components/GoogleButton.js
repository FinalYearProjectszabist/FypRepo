import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert as RNAlert, Pressable, Text, View } from 'react-native';
import { getGoogleIdToken, googleErrorMessage, googleSignInAvailable, isExpoGo } from '../lib/google';
import { colors } from '../lib/theme';

/**
 * "Continue with Google". onIdToken(idToken) is called after the user picks an account.
 * In Expo Go (where Google's native SDK is missing) it explains how to get it working instead.
 */
export default function GoogleButton({ onIdToken, onError, label = 'Continue with Google' }) {
  const [busy, setBusy] = useState(false);

  const press = async () => {
    if (!googleSignInAvailable) {
      RNAlert.alert(
        'Google sign-in',
        isExpoGo
          ? 'Google sign-in does not work inside Expo Go. Install the app build (APK) made with EAS — see mobile/README.md → "Google Sign-In".'
          : 'Google sign-in is not configured for this build (googleWebClientId in app.json, Android only).',
      );
      return;
    }
    setBusy(true);
    try {
      const idToken = await getGoogleIdToken();
      if (idToken) await onIdToken(idToken);
    } catch (err) {
      onError?.(googleErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Pressable onPress={press} disabled={busy}
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
          backgroundColor: '#fff', borderRadius: 12, paddingVertical: 13, borderWidth: 1, borderColor: colors.borderStrong,
          opacity: pressed || busy ? 0.85 : 1,
        })}>
        {busy ? <ActivityIndicator color="#1f2937" /> : <Ionicons name="logo-google" size={18} color="#ea4335" />}
        <Text style={{ color: '#1f2937', fontWeight: '700', fontSize: 15 }}>{label}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <Text style={{ color: colors.faint, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 }}>OR</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>
    </View>
  );
}
