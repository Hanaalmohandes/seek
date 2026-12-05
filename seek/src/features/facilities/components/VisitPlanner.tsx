import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { useSchedule, formatTime } from '@/features/schedule';
import { useLocations } from '@/features/campus/hooks/useLocations';
import { START_POINTS, NODES, EDGES, METRES_PER_UNIT } from '@/features/campus/data/campus';
import { walkingRoute } from '@/features/campus/utils/walkingRoute';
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
  const { lectures } = useSchedule(),
    { scannedStartId, getLocation, getBuilding } = useLocations();
  const [open, setOpen] = useState(false),
    [demo, setDemo] = useState(false),
    [selectStart, setSelectStart] = useState(false);
  const [startId, setStart] = useState(scannedStartId ?? 'gate-1'),
    [service, setService] = useState(facility.services[0] ?? 'Visit'),
    [duration, setDuration] = useState(5);
  const when = demo ? example : now,
    schedule = nextClass(lectures, when);
  const origin = START_POINTS.find((s) => s.id === startId);
  const buildingFor = (locationId: string) => getBuilding(getLocation(locationId)?.buildingId ?? locationId);
  const facilityBuilding = buildingFor(facility.locationId),
    lectureBuilding = schedule.next && buildingFor(schedule.next.locationId);
  const inbound =
    origin && facilityBuilding && walkingRoute(origin, facilityBuilding, NODES, EDGES, METRES_PER_UNIT);
  const departure = START_POINTS.find((s) => s.nodeId === facilityBuilding?.entranceNode);
  const onward =
    departure && lectureBuilding && walkingRoute(departure, lectureBuilding, NODES, EDGES, METRES_PER_UNIT);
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
        {demo ? 'Example visit · Sunday 29 November, 10:35 AM' : 'Cairo time · ' + clock(schedule.minute)} ·
        Sample timetable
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
          <AppButton
            label={'Starting from ' + (origin?.label ?? 'Choose a start')}
            variant="secondary"
            onPress={() => setSelectStart(!selectStart)}
          />
          {selectStart && (
            <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
              {START_POINTS.map((s) => (
                <Chip
                  key={s.id}
                  label={s.label}
                  selected={startId === s.id}
                  onPress={() => {
                    setStart(s.id);
                    setSelectStart(false);
                  }}
                />
              ))}
            </ScrollView>
          )}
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
          {inbound && onward ? (
            <>
              <Text className="font-body text-slate">
                {inbound.minutes} min walk there + {duration} min visit + {onward.minutes} min walk to class
              </Text>
              <Text accessibilityLiveRegion="polite" className="font-heavy text-xl text-navy">
                {visitEstimate(
                  facility,
                  notices,
                  when,
                  schedule.until!,
                  inbound.minutes,
                  duration,
                  onward.minutes
                )}
              </Text>
              <Text className="font-body text-xs text-slate">
                Walking estimates use building entrances. Include queues and indoor walking in your visit
                time.
              </Text>
            </>
          ) : (
            <Text className="font-body text-slate">A mapped route is unavailable for this visit.</Text>
          )}
        </>
      )}
      <AppButton variant="ghost" label="Close planner" onPress={() => setOpen(false)} />
    </Card>
  );
}
