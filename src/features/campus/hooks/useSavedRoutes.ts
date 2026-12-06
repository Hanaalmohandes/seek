import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { usePersonalHub } from '@/features/personal-hub';
import { savedRouteStore, type SavedRoute } from '../services/savedRoutes';

export const savedRoutes = savedRouteStore(AsyncStorage);
export function useRouteOwner() {
  const { profile, loading, loadError } = usePersonalHub();
  return !loading && !loadError ? profile.studentId : '';
}
export function useSavedRoutes(owner: string) {
  const [rows, setRows] = useState<SavedRoute[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setState('loading');
    savedRoutes.list(owner).then(items => {
      if (active) { setRows(items); setState('ready'); }
    }).catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [owner, attempt]));
  return { rows, state, setRows, retry: () => setAttempt(value => value + 1) };
}
