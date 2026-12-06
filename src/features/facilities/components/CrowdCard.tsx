import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppButton } from '@/components/ui/AppButton';
import { crowdLevels as levels, fetchCrowd, type Crowd, type CrowdLevel as Level } from '../services/catalog';

export function CrowdCard({ facilityId, live }: { facilityId: string; live: boolean }) {
  const [crowd, setCrowd] = useState<Crowd | null>(null),
    [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const active = useRef(false),
    sending = useRef(false),
    sequence = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const refresh = useCallback(
    async function load(level?: Level) {
      if (!active.current || sending.current) return;
      clearTimeout(timer.current);
      const request = ++sequence.current;
      if (level) {
        sending.current = true;
        setPending(true);
      }
      setError('');
      let delay = 30000;
      let expires = false;
      try {
        const result = await fetchCrowd(facilityId, level);
        if (active.current && sequence.current === request) {
          setCrowd(result);
          if (result.expiresInMs !== null) expires = result.expiresInMs <= delay;
          if (result.expiresInMs !== null) delay = Math.max(150, Math.min(delay, result.expiresInMs + 50));
        }
      } catch {
        if (active.current && sequence.current === request) {
          setCrowd(null);
          setError(
            level
              ? 'Could not confirm your report. Check your connection and retry.'
              : 'Crowd updates are unavailable. Please retry.'
          );
        }
      } finally {
        if (sequence.current === request && active.current) {
          sending.current = false;
          setPending(false);
          timer.current = setTimeout(() => {
            if (expires) setCrowd(null);
            void load();
          }, delay);
        }
      }
    },
    [facilityId]
  );
  useFocusEffect(
    useCallback(() => {
      active.current = live;
      setCrowd(null);
      setPending(false);
      setError('');
      if (live) void refresh();
      return () => {
        active.current = false;
        sending.current = false;
        sequence.current++;
        clearTimeout(timer.current);
      };
    }, [live, refresh])
  );
  const total = crowd ? levels.reduce((n, v) => n + crowd.counts[v], 0) : 0;
  const top = crowd ? levels.filter((l) => crowd.counts[l] === Math.max(...Object.values(crowd.counts))) : [];
  const age = Math.floor((crowd?.latestAgeMs ?? 0) / 60000);
  return (
    <Card className="gap-3">
      <Text className="font-heavy text-lg text-navy">How busy is it?</Text>
      <Text accessibilityLiveRegion="polite" className="font-body text-slate">
        {!live
          ? 'Connect to the campus service to see and share reports.'
          : error ||
            (!crowd
              ? 'Checking recent reports…'
              : !total
                ? 'No reports in the last 30 minutes.'
                : (top.length === 1 ? top[0] : 'Mixed reports') +
                  ' · ' +
                  total +
                  ' recent report' +
                  (total === 1 ? '' : 's') +
                  ' · ' +
                  (age ? 'updated ' + age + ' min ago' : 'updated just now'))}
      </Text>
      {!!total && crowd && (
        <Text className="font-body text-sm text-slate">
          {levels.map((l) => l + ' ' + crowd.counts[l]).join('  ·  ')}
        </Text>
      )}
      {live && (
        <>
          <View className="flex-row flex-wrap gap-2">
            {levels.map((l) => (
              <AppButton
                key={l}
                disabled={pending}
                variant={crowd?.own === l ? 'primary' : 'secondary'}
                label={l}
                onPress={() => void refresh(l)}
              />
            ))}
          </View>
          {!!crowd?.own && (
            <Text className="font-body text-sm text-navy">Your current report · {crowd.own}</Text>
          )}
          {!!error && (
            <AppButton label="Retry crowd updates" variant="ghost" onPress={() => void refresh()} />
          )}
        </>
      )}
    </Card>
  );
}
