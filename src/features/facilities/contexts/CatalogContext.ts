import { createContext } from 'react';
import type { Facility, Notice } from '../types';
export const CatalogContext = createContext<{
  facilities: Facility[]; announcements: Notice[]; loading: boolean; error: string | null;
  mode: 'offline' | 'live'; reload: () => void;
} | null>(null);
