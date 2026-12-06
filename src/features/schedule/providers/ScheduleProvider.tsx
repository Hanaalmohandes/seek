import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { useAuth } from '@/features/auth';
import { usePersonalHub } from '@/features/personal-hub';
import { LOCATIONS } from '@/features/campus';
import { ScheduleContext } from '../contexts/ScheduleContext';
import { cloudScheduleStore } from '../services/cloudScheduleStore';
import { scheduleStore } from '../services/scheduleStore';
import { reconcileReminders, requestReminders } from '../services/reminders';
import type { Lecture, Day } from '../types';

const locationIds = LOCATIONS.map(place => place.id);
const deviceStore = scheduleStore(AsyncStorage, locationIds);
const accountStore = cloudScheduleStore(locationIds);
export function ScheduleProvider({ children }: PropsWithChildren) {
  const { account } = useAuth();
  const { profile, preferences, loading: profileLoading, loadError } = usePersonalHub();
  const store = account ? accountStore : deviceStore;
  const owner = account ? account.uid : profileLoading || loadError ? '' : profile.studentId;
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const [result, setResult] = useState({ owner: '', lectures: [] as Lecture[] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(null);
    if (owner) store.list(owner).then(lectures => {
      if (active) setResult({ owner, lectures });
    }).catch(() => {
      if (active) setError('Your schedule could not be loaded. Retry before making changes.');
    }).finally(() => { if (active) setLoading(false); });
    else if (!profileLoading) { setLoading(false); setError('Load your profile to use your schedule.'); }
    return () => { active = false; };
  }, [owner, store, profileLoading, attempt]);
  const lectures = result.owner === owner ? result.lectures : [];
  const ready = !!owner && !loading && !error && result.owner === owner;
  useEffect(() => {
    if (!ready) { void reconcileReminders([], false).catch(() => {}); return; }
    let active = true;
    reconcileReminders(lectures, preferences.remindersEnabled).then(() => {
      if (active) setReminderError(null);
    }).catch(err => { if (active) setReminderError(err instanceof Error ? err.message : 'Reminder setup failed.'); });
    return () => { active = false; };
  }, [lectures, ready, preferences.remindersEnabled]);
  const mutate = useCallback(async (operation: () => Promise<Lecture[]>) => {
    if (!ready || writing.current) throw new Error('Please wait for your schedule to finish loading or saving.');
    writing.current = true; setSaving(true);
    try {
      const rows = await operation();
      if (currentOwner.current === owner) setResult({ owner, lectures: rows });
    } finally { writing.current = false; setSaving(false); }
  }, [ready, owner]);
  const value = useMemo(() => ({
    lectures, loading: loading || profileLoading, error, saving, reminderError,
    getLecture: (id: string) => lectures.find(lecture => lecture.id === id),
    lecturesOn: (day: Day) => lectures.filter(lecture => lecture.day === day).sort((a,b) => a.start.localeCompare(b.start)),
    reload: () => setAttempt(value => value + 1),
    saveLecture: (lecture: Lecture) => mutate(() => store.save(owner, lecture)),
    deleteLecture: (id: string) => mutate(() => store.remove(owner, id)),
    enableReminders: async () => {
      if (!preferences.remindersEnabled) throw new Error('Turn on Class reminders in Profile first.');
      await requestReminders();
      await reconcileReminders(lectures, true);
      setReminderError(null);
    },
  }), [lectures, loading, profileLoading, error, saving, reminderError, mutate, owner, store, preferences.remindersEnabled]);
  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}
