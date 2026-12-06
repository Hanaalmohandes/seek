import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { fetchUpcomingHolidays, toHolidayFailure, type Holiday, type HolidayFailure } from '../services/holidays';
import { formatDate } from '../utils/time';
import { Notice } from './Notice';

const MESSAGES: Record<HolidayFailure, { title: string; message: string }> = {
  'no-key': { title: 'Public holidays aren’t set up', message: 'Add EXPO_PUBLIC_GOOGLE_API_KEY to the .env file and restart the app.' },
  offline: { title: 'Couldn’t reach Google Calendar', message: 'Check your connection and try again.' },
  api: { title: 'Google Calendar didn’t respond', message: 'Please try again in a moment.' },
};

export function HolidaysCard() {
  const [holidays, setHolidays] = useState<Holiday[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<HolidayFailure | null>(null);

  async function load() {
    setLoading(true); setFailed(null);
    try { setHolidays(await fetchUpcomingHolidays()); }
    catch (error) { setFailed(toHolidayFailure(error)); }
    finally { setLoading(false); }
  }

  if (failed) return <Notice title={MESSAGES[failed].title} message={MESSAGES[failed].message} actionLabel="Try again" onAction={load} />;

  const text = holidays === null
    ? 'See upcoming public holidays in Egypt.'
    : holidays.length === 0 ? 'No upcoming holidays found.'
    : holidays.map(h => `${h.name} · ${formatDate(h.date)}`).join('\n');

  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-navy px-4 py-3.5">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-navy-soft">
        <Ionicons name="calendar-outline" size={18} color={colors.gold} />
      </View>
      <View className="flex-1">
        <Text className="font-heavy text-base text-white">Public holidays</Text>
        <Text className="font-body text-xs text-apricot">{text}</Text>
      </View>
      <Pressable onPress={load} disabled={loading} accessibilityRole="button" accessibilityLabel="Load public holidays"
        className="rounded-full bg-gold px-4 py-2 active:opacity-80">
        <Text className="font-heavy text-sm text-white">{loading ? 'Loading…' : holidays === null ? 'Show' : 'Refresh'}</Text>
      </Pressable>
    </View>
  );
}
