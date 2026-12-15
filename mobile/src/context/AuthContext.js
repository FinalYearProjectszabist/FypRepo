import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadToken, saveToken, setUnauthorizedHandler } from '../lib/api';
import { authApi } from '../lib/endpoints';
import { googleSignOut } from '../lib/google';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await saveToken(null);
    setUser(null);
    googleSignOut();
  }, []);

  // Restore the session when the app starts.
  useEffect(() => {
    setUnauthorizedHandler(() => { logout(); });
    (async () => {
      const token = await loadToken();
      if (token) {
        try {
          setUser(await authApi.me());
        } catch {
          await saveToken(null);
        }
      }
      setLoading(false);
    })();
  }, [logout]);

  /** Call with a successful AuthResponse ({ accessToken, user }). */
  const completeLogin = useCallback(async (auth) => {
    await saveToken(auth.accessToken);
    setUser(auth.user);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, completeLogin, logout }),
    [user, loading, completeLogin, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export const ROLE_LABEL = { DRIVER: 'EV Driver', STATION_OWNER: 'Station Owner', ADMIN: 'Admin' };
