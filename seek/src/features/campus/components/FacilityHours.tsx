import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { watchFacilityHours, type FacilityHours as HoursRow } from '../services/localFacilities';

export function FacilityHours({ locationIds }: { locationIds: string[] }) {
  const [rows, setRows] = useState<HoursRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ids = locationIds.join(',');
  useEffect(() => {
    setRows(null);
    setFailed(false);
    if (!ids) { setRows([]); return; }
    return watchFacilityHours(ids.split(','), setRows, () => setFailed(true));
  }, [ids, attempt]);
  return <View className="gap-2">
    <Text className="font-heavy text-lg text-navy">Facility hours</Text>
    {failed ? <>
      <Text className="font-body text-sm text-slate">Facility hours could not be loaded from the local backend.</Text>
      <AppButton label="Retry hours" variant="secondary" onPress={() => setAttempt(value => value + 1)} />
    </> : rows === null ? <Text className="font-body text-sm text-slate">Loading hours…</Text>
      : rows.length === 0 ? <Text className="font-body text-sm text-slate">No facility hours listed here.</Text>
      : rows.map(row => <View key={row.id}>
        <Text className="font-semibold text-base text-navy">{row.name}</Text>
        <Text className="font-body text-sm text-slate">{row.hours}</Text>
      </View>)}
  </View>;
}
