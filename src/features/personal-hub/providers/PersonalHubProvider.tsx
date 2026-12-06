import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { validateProfile } from '../services/validation';
import { avatarUrl, loadAccountFavorites, loadAccountProfile, saveAccountFavorites, saveAccountProfile, uploadAvatar, useAuth, type Account } from '@/features/auth';

import { PersonalHubContext } from '../contexts/PersonalHubContext';
import { DEFAULT_PREFERENCES, DEFAULT_PROFILE } from '../data/defaults';
import { isCampusPlace } from '../data/places';
import { getFavorites, getPreferences, getProfile, saveFavorites, saveProfileSettings } from '../services/storage';
import type { Preferences, Profile } from '../types';

async function readSavedData(account: Account | null) {
  const [local, preferences, favoriteIds] = await Promise.all([getProfile(), getPreferences(), getFavorites()]);
  if (!account) return { profile: local, preferences, favoriteIds, photoPath: undefined };
  const [cloud, cloudFavorites] = await Promise.all([loadAccountProfile(), loadAccountFavorites()]);
  const photoPath = cloud?.photoPath;
  const photoUri = photoPath ? await avatarUrl(photoPath).catch(() => local.photoUri) : local.photoUri;
  const profile: Profile = cloud
    ? { name: cloud.name, studentId: cloud.studentId, faculty: cloud.faculty, email: account.email, photoUri }
    : { ...local, email: account.email };
  return { profile, preferences, favoriteIds: cloudFavorites ? cloudFavorites.filter(isCampusPlace) : favoriteIds, photoPath };
}

export function PersonalHubProvider({ children }: PropsWithChildren) {
  const { account } = useAuth();
  const accountRef = useRef(account);
  accountRef.current = account;
  const photoPathRef = useRef<string | undefined>(undefined);
  const [saved, setSaved] = useState({ profile: DEFAULT_PROFILE, preferences: DEFAULT_PREFERENCES, favoriteIds: [] as string[] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [favoritesError, setFavoritesError] = useState<string | null>(null);
  const [savingFavorites, setSavingFavorites] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const ready = useRef(false);
  const favoritesRef = useRef<string[]>([]);
  const favoritesWrite = useRef(false);
  const profileWrite = useRef(false);
  const loadingRef = useRef(true);

  const acceptSavedData = useCallback(({ photoPath, ...data }: Awaited<ReturnType<typeof readSavedData>>) => {
    photoPathRef.current = photoPath;
    favoritesRef.current = data.favoriteIds;
    ready.current = true;
    setSaved(data);
    setLoadError(null);
    setFavoritesError(null);
  }, []);

  useEffect(() => {
    let active = true;
    ready.current = false;
    loadingRef.current = true;
    setLoading(true);
    readSavedData(account)
      .then(data => { if (active) acceptSavedData(data); })
      .catch(() => { if (active) setLoadError('Your saved details could not be loaded. Please try again.'); })
      .finally(() => {
        if (active) { loadingRef.current = false; setLoading(false); }
      });
    return () => { active = false; };
  }, [acceptSavedData, account]);

  const reload = useCallback(async () => {
    if (loadingRef.current || favoritesWrite.current || profileWrite.current) return;
    loadingRef.current = true;
    ready.current = false;
    setLoading(true);
    setLoadError(null);
    try { acceptSavedData(await readSavedData(accountRef.current)); }
    catch { setLoadError('Your saved details could not be loaded. Please try again.'); }
    finally { loadingRef.current = false; setLoading(false); }
  }, [acceptSavedData]);

  const toggleFavorite = useCallback(async (id: string) => {
    if (!ready.current || favoritesWrite.current || !isCampusPlace(id)) return;
    favoritesWrite.current = true;
    const previous = favoritesRef.current;
    const next = previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id];
    favoritesRef.current = next;
    setSaved(current => ({ ...current, favoriteIds: next }));
    setSavingFavorites(true);
    setFavoritesError(null);
    try {
      if (accountRef.current) await saveAccountFavorites(next);
      await saveFavorites(next);
    }
    catch {
      favoritesRef.current = previous;
      setSaved(current => ({ ...current, favoriteIds: previous }));
      setFavoritesError('Your change could not be saved. Please try again.');
    } finally { favoritesWrite.current = false; setSavingFavorites(false); }
  }, []);

  const updateProfile = useCallback(async (profile: Profile, preferences: Preferences) => {
    if (!ready.current) throw new Error('Your saved details are not ready. Please try again.');
    if (profileWrite.current) throw new Error('Your profile is already being saved.');
    const invalid = validateProfile(profile, Boolean(accountRef.current));
    if (invalid) throw new Error(invalid);
    profileWrite.current = true;
    setSavingProfile(true);
    const signedIn = accountRef.current;
    const nextProfile = { ...profile, name: profile.name.trim(), studentId: profile.studentId.trim(), faculty: profile.faculty.trim(), email: signedIn ? signedIn.email : profile.email.trim() };
    const nextPreferences = { ...preferences };
    try {
      if (signedIn) {
        let photoPath = photoPathRef.current;
        if (nextProfile.photoUri && !/^https?:/.test(nextProfile.photoUri)) photoPath = await uploadAvatar(nextProfile.photoUri);
        await saveAccountProfile({ name: nextProfile.name, studentId: nextProfile.studentId, faculty: nextProfile.faculty, email: nextProfile.email, photoPath });
        photoPathRef.current = photoPath;
      }
      await saveProfileSettings(nextProfile, nextPreferences);
      setSaved(current => ({ ...current, profile: nextProfile, preferences: nextPreferences }));
    } finally { profileWrite.current = false; setSavingProfile(false); }
  }, []);

  const value = useMemo(() => ({ ...saved, loading, loadError, favoritesError, savingFavorites, savingProfile, reload, toggleFavorite, updateProfile }),
    [saved, loading, loadError, favoritesError, savingFavorites, savingProfile, reload, toggleFavorite, updateProfile]);

  return <PersonalHubContext.Provider value={value}>{children}</PersonalHubContext.Provider>;
}
