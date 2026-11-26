import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { api, ApiError, type User } from './api';

const KEY = 'carelog.userId';

// SecureStore keeps the id in the iOS Keychain / Android Keystore. It is not available on web.
const store = {
  get: () => (Platform.OS === 'web' ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v)),
  clear: () => (Platform.OS === 'web' ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY)),
};

interface Session {
  ready: boolean;
  user: User | null;
  start: (displayName?: string) => Promise<void>;
  signOutAndDelete: () => Promise<void>;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      const id = await store.get();
      if (id) {
        try {
          setUser(await api.me(id));
        } catch (e) {
          // The account was deleted on the server: start fresh. Keep the id if the API is just unreachable.
          if (e instanceof ApiError && e.status === 401) await store.clear();
          else setUser({ id, displayName: null, consentedAt: '' });
        }
      }
      setReady(true);
    })();
  }, []);

  const start = useCallback(async (displayName?: string) => {
    const u = await api.createUser(displayName?.trim() || undefined);
    await store.set(u.id);
    setUser(u);
  }, []);

  const signOutAndDelete = useCallback(async () => {
    if (user) await api.deleteMe(user.id);
    await store.clear();
    setUser(null);
  }, [user]);

  const value = useMemo(() => ({ ready, user, start, signOutAndDelete }), [ready, user, start, signOutAndDelete]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession outside SessionProvider');
  return s;
}

/** For screens inside the signed-in area, where a user always exists. */
export function useUserId(): string {
  const { user } = useSession();
  if (!user) throw new Error('No user');
  return user.id;
}
