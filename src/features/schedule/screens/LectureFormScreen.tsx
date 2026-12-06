import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type PropsWithChildren } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useLocations } from '@/features/campus';
import { usePersonalHub } from '@/features/personal-hub';
import { routes, type LectureFormParams } from '@/navigation/types';
import { ROOMS } from '@/features/campus/data/rooms';
import { DAYS, TYPE_META } from '../data/samples';
import { LECTURE_REMINDER_OPTIONS, defaultLectureReminder } from '../data/reminders';
import { Notice } from '../components/Notice';
import { useSchedule } from '../hooks/useSchedule';
import { validateLecture, type LectureErrors } from '../services/scheduleStore';
import type { Lecture, LectureType, Day } from '../types';

function Field({ label, error, children }: PropsWithChildren<{ label: string; error?: string }>) {
  return <View className="gap-2"><Text className="font-semibold text-sm text-slate">{label}</Text>{children}
    {!!error && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{error}</Text>}</View>;
}
export default function LectureFormScreen() {
  const { id } = useLocalSearchParams<LectureFormParams>();
  const { loading, error, reload, getLecture } = useSchedule();
  if (loading || error) return <View className="flex-1 justify-center gap-4 bg-paper p-5">
    <Text>{loading ? 'Loading your schedule…' : error}</Text>
    {!!error && <AppButton label="Retry schedule" onPress={reload} />}
    <AppButton label="Back to schedule" onPress={() => router.replace(routes.schedule())} />
  </View>;
  const editing = id ? getLecture(id) : undefined;
  if (id && !editing) return <View className="flex-1 justify-center gap-4 bg-paper p-5"><Text>This lecture was not found.</Text><AppButton label="Back to schedule" onPress={() => router.replace(routes.schedule())} /></View>;
  return <Editor key={id ?? 'new'} editing={editing} />;
}
function Editor({ editing }: { editing?: Lecture }) {
  const insets = useSafeAreaInsets();
  const { lectures, saving, saveLecture, deleteLecture } = useSchedule();
  const { locations } = useLocations();
  const { preferences } = usePersonalHub();
  const generatedId = useRef(Crypto.randomUUID());
  const [courseCode, setCourseCode] = useState(editing?.courseCode ?? '');
  const [courseName, setCourseName] = useState(editing?.courseName ?? '');
  const [type, setType] = useState<LectureType>(editing?.type ?? 'lecture');
  const [room, setRoom] = useState(editing?.room ?? '');
  const [day, setDay] = useState<Day>(editing?.day ?? 'sun');
  const [start, setStart] = useState(editing?.start ?? '09:00');
  const [end, setEnd] = useState(editing?.end ?? '10:00');
  const [lecturer, setLecturer] = useState(editing?.lecturer ?? '');
  const [reminder, setReminder] = useState<number | null>(() => editing ? editing.reminderMinutes : defaultLectureReminder(preferences));
  const [errors, setErrors] = useState<LectureErrors>({});
  const [failure, setFailure] = useState('');
  const [deleting, setDeleting] = useState(false);
  const roomInfo = ROOMS.find(row => row.code.toLowerCase().replace(/[\s-]/g,'') === room.toLowerCase().replace(/[\s-]/g,''));
  async function save() {
    const lecture: Lecture = { id: editing?.id ?? generatedId.current, courseCode, courseName, type, room: roomInfo?.code ?? room, locationId: roomInfo?.locationId ?? '', day, start, end, lecturer, reminderMinutes: reminder };
    const nextErrors = validateLecture(lecture, lectures, locations.map(place => place.id));
    setErrors(nextErrors); setFailure('');
    if (Object.keys(nextErrors).length) return;
    try { await saveLecture(lecture); router.replace(routes.lecture({ id: lecture.id })); }
    catch (err) { setFailure(err instanceof Error ? err.message : 'Could not save. Your entries are still here.'); }
  }
  async function remove() {
    if (!editing) return;
    try { await deleteLecture(editing.id); router.replace(routes.schedule()); }
    catch { setFailure('Could not delete this lecture. Please try again.'); }
  }
  return <View className="flex-1 bg-paper" style={{ paddingTop: insets.top + 8 }}>
    <View className="flex-row items-center gap-3 px-5 pb-4">
      <IconButton icon="close" label="Close without saving" onPress={() => { if (!saving) router.replace(routes.schedule()); }} />
      <Text className="font-heavy text-2xl text-navy">{editing ? 'Edit lecture' : 'Add lecture'}</Text>
    </View>
    <ScrollView contentContainerClassName="gap-5 px-5" contentContainerStyle={{ paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
      {!!failure && <Notice title="Please try again" message={failure} />}
      <Field label="Course" error={errors.course}>
        <Input accessibilityLabel="Course code" placeholder="CS 301" value={courseCode} onChangeText={setCourseCode} editable={!saving} autoCapitalize="characters" />
        <Input accessibilityLabel="Course name" placeholder="Course name" value={courseName} onChangeText={setCourseName} editable={!saving} />
      </Field>
      <Field label="Type"><View className="flex-row flex-wrap gap-2">{(Object.keys(TYPE_META) as LectureType[]).map(value => <Chip key={value} label={TYPE_META[value].label} selected={type === value} onPress={() => { if (!saving) setType(value); }} />)}</View></Field>
      <Field label="Room" error={errors.room}>
        <Input accessibilityLabel="Room code" placeholder="H-201" value={room} onChangeText={setRoom} editable={!saving} />
        <View className="flex-row flex-wrap gap-2">{ROOMS.map(value => <Chip key={value.id} label={value.code} selected={room === value.code} onPress={() => { if (!saving) setRoom(value.code); }} />)}</View>
      </Field>
      <Field label="Day"><View className="flex-row flex-wrap gap-2">{DAYS.map(value => <Chip key={value.id} label={value.short} selected={day === value.id} onPress={() => { if (!saving) setDay(value.id); }} />)}</View></Field>
      <Field label="Time" error={[errors.time,errors.overlap].filter(Boolean).join(' ')}>
        <Text className="font-body text-sm text-slate">Use 24-hour times, HH:MM.</Text>
        <Input accessibilityLabel="Start time" placeholder="09:00" value={start} onChangeText={setStart} editable={!saving} maxLength={5} />
        <Input accessibilityLabel="End time" placeholder="10:00" value={end} onChangeText={setEnd} editable={!saving} maxLength={5} />
      </Field>
      <Field label="Lecturer (optional)"><Input accessibilityLabel="Lecturer" value={lecturer} onChangeText={setLecturer} editable={!saving} /></Field>
      <Field label="Remind me" error={errors.reminder}><View className="flex-row flex-wrap gap-2">{LECTURE_REMINDER_OPTIONS.map(value => <Chip key={String(value)} label={value === null ? 'Off' : value + ' min'} selected={reminder === value} onPress={() => { if (!saving) setReminder(value); }} />)}</View>
        <Text className="font-body text-sm text-slate">Enable phone notifications from Schedule. Class reminders in Profile must also be on.</Text>
      </Field>
      <AppButton disabled={saving} label={saving ? 'Saving…' : editing ? 'Save changes' : 'Save lecture'} onPress={() => void save()} />
      {editing && <AppButton disabled={saving} label="Delete lecture" variant="ghost" icon="trash-outline" onPress={() => setDeleting(true)} />}
      {deleting && <View className="gap-3"><Text>Delete this lecture and its reminder?</Text><AppButton disabled={saving} label="Confirm delete" onPress={() => void remove()} /><AppButton disabled={saving} label="Keep lecture" variant="ghost" onPress={() => setDeleting(false)} /></View>}
    </ScrollView>
  </View>;
}
