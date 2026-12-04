import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { usePersonalHub } from '@/features/personal-hub';
import { recentSearchStore } from '../services/recentSearches';

const store = recentSearchStore(AsyncStorage);

export function useRecentSearches() {
  const { profile, loading, loadError } = usePersonalHub();
  const owner = loading || loadError ? '' : profile.studentId;
  const [result, setResult] = useState({ owner: '', ids: [] as string[] });
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    if (owner) {
      store.list(owner).then(items => {
        if (active) setResult({ owner, ids: items.map(item => item.locationId) });
      }).catch(() => { if (active) setError('Recent searches could not be loaded. You can still search.'); });
    }
    return () => { active = false; };
  }, [owner]));
  const record = (id: string) => {
    if (owner) {
      setError('');
      void store.record(owner, id).catch(() => setError('This place could not be saved to Recent.'));
    }
  };
  return { ids: owner && result.owner === owner ? result.ids : [], record, error };
}
