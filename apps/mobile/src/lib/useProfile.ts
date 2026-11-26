import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { api, type Profile } from './api';
import { useUserId } from './session';

/** Loads the profile and reloads it whenever the screen comes into focus (e.g. after chatting). */
export function useProfile() {
  const userId = useUserId();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setProfile(await api.profile(userId));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { userId, profile, loading, error, reload, setProfile };
}
