import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { usePersonalHub } from '@/features/personal-hub';
import { useSchedule } from '../hooks/useSchedule';
import { syncDeviceCalendar } from '../services/deviceCalendar';

export function DeviceCalendarSync() {
  const { lectures, loading, error, saving } = useSchedule();
  const { profile } = usePersonalHub();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const writing = useRef(false);
  async function sync() {
    if (writing.current) return;
    writing.current = true; setBusy(true); setMessage('');
    try {
      const count = await syncDeviceCalendar(lectures, profile.studentId);
      setMessage(count + ' lectures added to the "Seek lectures" calendar on this phone.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Your calendar could not be updated. Please try again.');
    } finally { writing.current = false; setBusy(false); }
  }
  return <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
    <Text className="font-heavy text-lg text-navy">Phone calendar</Text>
    <Text className="font-body text-sm text-slate">Add your weekly lectures to this phone's calendar. Each sync replaces the "Seek lectures" calendar, so deleted lectures are removed too. Times use Cairo time.</Text>
    <AppButton label={busy ? 'Syncing…' : 'Sync to phone calendar'} disabled={busy || loading || saving || !!error} onPress={() => void sync()} />
    {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-slate">{message}</Text>}
  </View>;
}
