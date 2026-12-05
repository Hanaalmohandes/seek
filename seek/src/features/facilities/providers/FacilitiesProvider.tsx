import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { usePersonalHub } from '@/features/personal-hub';
import { cacheNamespace } from '@/services/firebase/firebase';
import { initial, watchCatalog, type State } from '../services/catalog';
import { listenForPush } from '../services/push';
type Prefs = { language: 'en' | 'ar'; read: string[]; favorites: Record<string, string> };
const defaults: Prefs = { language: 'en', read: [], favorites: {} };
type Value = State & {
  prefs: Prefs;
  ready: boolean;
  preferenceError: string;
  save: (edit: (p: Prefs) => Prefs) => Promise<void>;
  retry: () => void;
};
const Context = createContext<Value | null>(null);
export function useFacilities() {
  const value = useContext(Context);
  if (!value) throw new Error('FacilitiesProvider missing');
  return value;
}
export function FacilitiesProvider({ children }: PropsWithChildren) {
  const { profile, loading } = usePersonalHub();
  const [state, setState] = useState(initial),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setState(initial);
    return watchCatalog(setState);
  }, [attempt]);
  useEffect(() => {
    let live = true;
    let stop: (() => void) | undefined;
    void listenForPush(
      (id) => {
        if (live) router.push({ pathname: '/announcements', params: { noticeId: id } });
      },
      () => {}
    )
      .then((fn) => {
        if (live) stop = fn;
        else fn();
      })
      .catch(() => {});
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  const key = cacheNamespace + '.reader.' + profile.studentId;
  const [prefs, setPrefs] = useState(defaults),
    [loaded, setLoaded] = useState(''),
    [preferenceError, setError] = useState('');
  const ref = useRef(defaults),
    queue = useRef(Promise.resolve()),
    current = useRef('');
  useEffect(() => {
    let live = true;
    current.current = key;
    setLoaded('');
    setError('');
    setPrefs(defaults);
    ref.current = defaults;
    if (!loading)
      void queue.current
        .then(() => AsyncStorage.getItem(key))
        .then((raw) => {
          if (!live) return;
          let p = defaults;
          if (raw) {
            try {
              const stored = JSON.parse(raw);
              if (stored && typeof stored === 'object' && !Array.isArray(stored)) p = stored;
            } catch {
              setError('Saved preferences could not be decoded. You can save your choices again.');
            }
          }
          const clean: Prefs = {
            language: p.language === 'ar' ? 'ar' : 'en',
            read: Array.isArray(p.read) ? p.read.filter((v: unknown) => typeof v === 'string') : [],
            favorites:
              p.favorites && typeof p.favorites === 'object'
                ? (Object.fromEntries(
                    Object.entries(p.favorites).filter(([, v]) => typeof v === 'string')
                  ) as Record<string, string>)
                : {},
          };
          ref.current = clean;
          setPrefs(clean);
          setLoaded(key);
        })
        .catch(() => {
          if (live) setError('Saved preferences could not be read. Retry to load them.');
        });
    return () => {
      live = false;
      current.current = '';
    };
  }, [key, loading, attempt]);
  async function save(edit: (p: Prefs) => Prefs) {
    if (loaded !== key) return;
    const task = queue.current.then(async () => {
      if (current.current !== key) return;
      const next = edit(ref.current);
      await AsyncStorage.setItem(key, JSON.stringify(next));
      if (current.current === key) {
        ref.current = next;
        setPrefs(next);
        setError('');
      }
    });
    queue.current = task.catch(() => {
      if (current.current === key) setError('Change could not be saved. Please try again.');
    });
    return queue.current;
  }
  return (
    <Context.Provider
      value={{
        ...state,
        prefs: loaded === key ? prefs : defaults,
        ready: loaded === key,
        preferenceError,
        save,
        retry: () => setAttempt((i) => i + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
