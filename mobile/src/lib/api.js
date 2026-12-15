import axios from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'ev_token';

/**
 * Backend URL. In development the phone reaches the backend on the same laptop that runs
 * `npx expo start`, so we reuse that laptop's IP from Expo's dev server address.
 * Set EXPO_PUBLIC_API_URL in mobile/.env to override.
 */
function resolveBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `http://${window.location.hostname}:8080/api`;
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.5:8081"
  const host = hostUri ? hostUri.split(':')[0] : null;
  if (host) return `http://${host}:8080/api`;
  return 'http://10.0.2.2:8080/api'; // Android emulator → host machine
}

export const API_URL = resolveBaseUrl();

let token = null;
let onUnauthorized = () => {};

// SecureStore (encrypted) on the phone; localStorage only for the browser preview.
const storage = Platform.OS === 'web'
  ? {
    get: async (k) => window.localStorage.getItem(k),
    set: async (k, v) => window.localStorage.setItem(k, v),
    remove: async (k) => window.localStorage.removeItem(k),
  }
  : { get: SecureStore.getItemAsync, set: SecureStore.setItemAsync, remove: SecureStore.deleteItemAsync };

export async function loadToken() {
  try {
    token = await storage.get(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

export async function saveToken(value) {
  token = value;
  try {
    if (value) await storage.set(TOKEN_KEY, value);
    else await storage.remove(TOKEN_KEY);
  } catch {
    // keep the in-memory token; the user will just sign in again next launch
  }
}

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Session expired / invalid token → sign out (auth endpoints handle their own 401s).
    if (error.response?.status === 401 && token && !error.config?.url?.startsWith('/auth/')) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

/** Turns an axios error into { message, code, fieldErrors } from the backend's ApiError body. */
export function parseError(error) {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    return {
      message: data.message || 'Something went wrong',
      code: data.code || null,
      fieldErrors: data.fieldErrors || {},
    };
  }
  return {
    message: error?.response
      ? 'Something went wrong'
      : `Cannot reach the server at ${API_URL}. Is the backend running and is the phone on the same Wi-Fi?`,
    code: null,
    fieldErrors: {},
  };
}

export default api;
