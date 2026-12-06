import { createContext } from 'react';

export type AuthStatus = 'loading' | 'signedOut' | 'guest' | 'signedIn';
export type Account = { uid: string; email: string };

export type AuthContextValue = {
  status: AuthStatus;
  account: Account | null;
  accountsAvailable: boolean;
  logIn: (email: string, password: string) => Promise<void>;
  signUp: (fields: { name: string; studentId: string; faculty: string; email: string; password: string }) => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  continueAsGuest: () => Promise<void>;
  showLogin: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
