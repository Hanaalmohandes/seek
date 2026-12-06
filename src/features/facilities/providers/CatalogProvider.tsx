import { isFacility, isNotice } from '../services/catalogValidation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { CatalogContext, type NoticePrefs } from '../contexts/CatalogContext';
import { facilities as bundledFacilities, announcements as bundledNotices } from '../data/samples';
import { catalogConfigured, subscribeCatalog } from '../services/catalog';
import type { Facility, Notice } from '../types';
const key = 'seek:catalog:v1';
const prefsKey = 'seek:notices:v1';
const defaultPrefs: NoticePrefs = { language: 'en', read: [] };
function cleanPrefs(value: unknown): NoticePrefs {
  if (!value || typeof value !== 'object') return defaultPrefs;
  const row = value as Record<string, unknown>;
  return { language: row.language === 'ar' ? 'ar' : 'en', read: Array.isArray(row.read) ? row.read.filter((id): id is string => typeof id === 'string') : [] };
}
export function CatalogProvider({ children }: PropsWithChildren) {
  const [data, setData] = useState({ facilities: bundledFacilities, announcements: bundledNotices });
  const [loading, setLoading] = useState(catalogConfigured);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'offline' | 'live'>('offline');
  const [attempt, setAttempt] = useState(0);
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [prefsReady, setPrefsReady] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const prefsRef = useRef(defaultPrefs);
  const prefsQueue = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(prefsKey).then(raw => {
      if (!active) return;
      let next = defaultPrefs;
      try { next = cleanPrefs(raw ? JSON.parse(raw) : null); } catch { setPrefsError('Saved notice settings could not be read. Your next change replaces them.'); }
      prefsRef.current = next; setPrefs(next); setPrefsReady(true);
    }).catch(() => { if (active) { setPrefsError('Notice settings could not be loaded.'); setPrefsReady(true); } });
    return () => { active = false; };
  }, []);
  const savePrefs = useCallback((edit: (prefs: NoticePrefs) => NoticePrefs) => {
    const task = prefsQueue.current.then(async () => {
      const next = cleanPrefs(edit(prefsRef.current));
      await AsyncStorage.setItem(prefsKey, JSON.stringify(next));
      prefsRef.current = next; setPrefs(next); setPrefsError(null);
    });
    prefsQueue.current = task.catch(() => setPrefsError('That change could not be saved. Please try again.'));
    return prefsQueue.current;
  }, []);
  useEffect(() => {
    let active = true;
    let stop = () => {};
    let current = { facilities: bundledFacilities, announcements: bundledNotices };
    setLoading(catalogConfigured); setError(null); setMode('offline');
    function saveCache() {
      void AsyncStorage.setItem(key, JSON.stringify(current)).catch(() => {
        if (active) setError('Updates are visible, but the offline copy could not be saved.');
      });
    }
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(key);
        const cached: unknown = raw ? JSON.parse(raw) : null;
        if (cached && typeof cached === 'object' && 'facilities' in cached && 'announcements' in cached &&
          Array.isArray(cached.facilities) && cached.facilities.every(isFacility) && Array.isArray(cached.announcements) && cached.announcements.every(isNotice)) {
          current = cached as { facilities: Facility[]; announcements: Notice[] };
          if (active) setData(current);
        }
      } catch { if (active) setError('The offline copy could not be loaded. Showing the bundled catalog.'); }
      if (!active || !catalogConfigured) return;
      let facilityReady = false, noticesReady = false;
      const finish = () => { if (facilityReady && noticesReady) { setLoading(false); setMode('live'); setError(null); saveCache(); } };
      const timeout = setTimeout(() => {
        if (active && !(facilityReady && noticesReady)) { setLoading(false); setError('Live updates are unavailable. Showing the last available catalog.'); }
      }, 10000);
      stop = subscribeCatalog(rows => {
        if (!active) return;
        facilityReady = true; current = { ...current, facilities: rows }; setData(current); finish();
      }, rows => {
        if (!active) return;
        noticesReady = true; current = { ...current, announcements: rows }; setData(current); finish();
      }, () => { if (active) { setLoading(false); setError('Live updates could not be loaded. You can still browse the saved catalog.'); } });
      const unsubscribe = stop;
      stop = () => { clearTimeout(timeout); unsubscribe(); };
    })();
    return () => { active = false; stop(); };
  }, [attempt]);
  return <CatalogContext.Provider value={{ ...data, loading, error, mode, reload: () => setAttempt(value => value + 1), prefs, prefsReady, prefsError, savePrefs }}>{children}</CatalogContext.Provider>;
}
