import { createContext } from 'react';
import type { Facility, Notice } from '../types';
export type NoticePrefs = { language: 'en' | 'ar'; read: string[] };
export const CatalogContext = createContext<{
  facilities: Facility[]; announcements: Notice[]; loading: boolean; error: string | null;
  mode: 'offline' | 'live'; reload: () => void;
  prefs: NoticePrefs; prefsReady: boolean; prefsError: string | null;
  savePrefs: (edit: (prefs: NoticePrefs) => NoticePrefs) => Promise<void>;
} | null>(null);
