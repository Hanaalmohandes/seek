import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { usePersonalHub } from '@/features/personal-hub';
import { useSchedule } from '../hooks/useSchedule';
import { syncGoogleCalendar } from '../services/googleCalendar';
export function CalendarSyncPanel({ authorize }: { authorize: () => Promise<string> }) {
  const { lectures, loading, error, saving } = useSchedule();
  const { profile } = usePersonalHub();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const writing = useRef(false);
  async function sync() {
    if (writing.current) return;
    writing.current = true; setBusy(true); setMessage('');
    try {
      const token = await authorize();
      const count = await syncGoogleCalendar(lectures, profile.studentId, token);
      setMessage(count + ' lectures synced. Only Seek-created events were updated or removed.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Google Calendar could not connect. Please try again.');
    } finally { writing.current = false; setBusy(false); }
  }
  return <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
    <Text className="font-heavy text-lg text-navy">Google Calendar</Text>
    <Text className="font-body text-sm text-slate">Sync your weekly lectures. Lectures deleted in Seek will be removed from Google on your next sync. Calendar times use Cairo time.</Text>
    <AppButton label={busy ? 'Syncing…' : 'Sync with Google Calendar'} disabled={busy || loading || saving || !!error} onPress={() => void sync()} />
    {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-slate">{message}</Text>}
  </View>;
}
