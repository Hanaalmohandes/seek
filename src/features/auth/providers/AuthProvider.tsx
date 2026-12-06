import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { firebaseConfigured, firebaseSession } from '@/services/firebase';

import { AuthContext, type Account, type AuthStatus } from '../contexts/AuthContext';
import * as accounts from '../services/account';

const GUEST_KEY = 'seek:auth:guest';

export function AuthProvider({ children }: PropsWithChildren) {
  const [account, setAccount] = useState<Account | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseConfigured);
  const [guest, setGuest] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(GUEST_KEY)
      .then(value => { if (active) setGuest(value === 'yes'); })
      .catch(() => { if (active) setGuest(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!firebaseConfigured) return;
    try {
      return onAuthStateChanged(firebaseSession().auth, user => {
        setAccount(previous => !user || user.isAnonymous ? null
          : previous?.uid === user.uid && previous.email === user.email ? previous : { uid: user.uid, email: user.email ?? '' });
        setAuthReady(true);
      });
    } catch { setAuthReady(true); }
  }, []);

  const setGuestChoice = useCallback(async (value: boolean) => {
    if (value) await AsyncStorage.setItem(GUEST_KEY, 'yes');
    else await AsyncStorage.removeItem(GUEST_KEY);
    setGuest(value);
  }, []);

  const status: AuthStatus = !authReady || guest === null ? 'loading' : account ? 'signedIn' : guest ? 'guest' : 'signedOut';

  const value = useMemo(() => ({
    status,
    account,
    accountsAvailable: firebaseConfigured,
    logIn: async (email: string, password: string) => { await accounts.logIn(email, password); },
    signUp: async (fields: Parameters<typeof accounts.signUp>[0]) => { await accounts.signUp(fields); },
    logOut: async () => { await accounts.logOut(); await setGuestChoice(false); },
    resetPassword: accounts.resetPassword,
    continueAsGuest: () => setGuestChoice(true),
    showLogin: () => setGuestChoice(false),
  }), [status, account, setGuestChoice]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
