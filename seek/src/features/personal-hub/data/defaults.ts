import { DEFAULT_REMINDER_MINUTES } from '@/features/schedule';

import type { Preferences, Profile } from '../types';

export const DEFAULT_FAVORITES = ['library', 'food-court'];
export const DEFAULT_PROFILE: Profile = { name: 'Maya', studentId: '239793', faculty: '', email: '' };
export const DEFAULT_PREFERENCES: Preferences = { remindersEnabled: true, reminderTime: `${DEFAULT_REMINDER_MINUTES} minutes before` };
