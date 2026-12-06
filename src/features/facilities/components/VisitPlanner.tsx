import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { useSchedule, formatTime } from '@/features/schedule';
import { clock, nextClass, visitEstimate } from '../availability';
import type { Facility, Notice } from '../types';

const example = new Date('2026-11-29T08:35:00Z');
export function VisitPlanner({
  facility,
  notices,
  now,
}: {
  facility: Facility;
  notices: Notice[];
  now: Date;
}) {
  const { lectures } = useSchedule();
  const [open, setOpen] = useState(false),
    [demo, setDemo] = useState(false);
  const [service, setService] = useState(facility.services[0] ?? 'Visit'),
    [duration, setDuration] = useState(5),
    [inbound, setInbound] = useState(5),
    [onward, setOnward] = useState(5);
  const when = demo ? example : now,
    schedule = nextClass(lectures, when);
  const title = 'Can I fit this in?';
  if (!open)
    return <AppButton label={title} icon="time-outline" variant="secondary" onPress={() => setOpen(true)} />;
  return (
    <Card className="gap-3">
      <Text className="font-heavy text-lg text-navy">Before my next lecture</Text>
      <View className="flex-row flex-wrap gap-2">
        <Chip label="Now" selected={!demo} onPress={() => setDemo(false)} />
        <Chip label="Try Sunday at 10:35" selected={demo} onPress={() => setDemo(true)} />
      </View>
      <Text className="font-body text-slate">
        {demo ? 'Example visit · Sunday 29 November, 10:35 AM' : 'Cairo time · ' + clock(schedule.minute)}
      </Text>
      {schedule.ongoing ? (
        <Text className="font-semibold text-navy">
          {schedule.ongoing.courseName} is in progress until {formatTime(schedule.ongoing.end)}.
        </Text>
      ) : !schedule.next ? (
        <Text className="font-semibold text-navy">No more classes today.</Text>
      ) : (
        <>
          <Text className="font-semibold text-navy">
            Next · {schedule.next.courseName} · {formatTime(schedule.next.start)} · {schedule.next.room}
          </Text>
          <Text className="font-semibold text-navy">What do you need?</Text>
          <View className="flex-row flex-wrap gap-2">
            {(facility.services.length ? facility.services : ['Visit']).map((s) => (
              <Chip key={s} label={s} selected={service === s} onPress={() => setService(s)} />
            ))}
          </View>
          <Text className="font-semibold text-navy">Time for {service.toLowerCase()}</Text>
          <View className="flex-row flex-wrap gap-2">
            {[5, 10, 15, 30].map((m) => (
              <Chip key={m} label={m + ' min'} selected={duration === m} onPress={() => setDuration(m)} />
            ))}
          </View>
          <Text className="font-semibold text-navy">Your walk there</Text>
          <View className="flex-row flex-wrap gap-2">
            {[2, 5, 10, 15].map((m) => (
              <Chip key={m} label={m + ' min'} selected={inbound === m} onPress={() => setInbound(m)} />
            ))}
          </View>
          <Text className="font-semibold text-navy">Your walk on to class</Text>
          <View className="flex-row flex-wrap gap-2">
            {[2, 5, 10, 15].map((m) => (
              <Chip key={m} label={m + ' min'} selected={onward === m} onPress={() => setOnward(m)} />
            ))}
          </View>
          <Text className="font-body text-slate">
            {inbound} min walk there + {duration} min visit + {onward} min walk to class
          </Text>
          <Text accessibilityLiveRegion="polite" className="font-heavy text-xl text-navy">
            {visitEstimate(facility, notices, when, schedule.until!, inbound, duration, onward)}
          </Text>
          <Text className="font-body text-xs text-slate">
            Seek has no measured walking times on campus, so the walks are your own estimate. Add time for queues.
          </Text>
        </>
      )}
      <AppButton variant="ghost" label="Close planner" onPress={() => setOpen(false)} />
    </Card>
  );
}
