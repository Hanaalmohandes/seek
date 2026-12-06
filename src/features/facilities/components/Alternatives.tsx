import { router } from 'expo-router';
import { Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppButton } from '@/components/ui/AppButton';
import type { Facility, Notice } from '../types';
import { alternatives, availability } from '../availability';

export function Alternatives({
  facility,
  facilities,
  notices,
  now,
  arabic = false,
}: {
  facility: Facility;
  facilities: Facility[];
  notices: Notice[];
  now: Date;
  arabic?: boolean;
}) {
  if (availability(facility, notices, now).state !== 'closed') return null;
  const options = alternatives(facility, facilities, notices, now);
  return (
    <Card variant="muted" className="gap-2">
      <Text className="font-heavy text-lg text-navy">
        {arabic ? 'بدائل مفتوحة الآن' : 'Open alternatives'}
      </Text>
      {!options.length && (
        <Text className="font-body text-slate">
          {arabic
            ? 'لا يوجد مرفق مفتوح يقدم خدمة مماثلة.'
            : 'No open facility offers the same service right now.'}
        </Text>
      )}
      {options.map(({ facility: other, shared }) => (
        <AppButton
          key={other.id}
          variant="secondary"
          label={other.name + ' · ' + shared.join(', ')}
          onPress={() => router.push({ pathname: '/facility/[id]', params: { id: other.id } })}
        />
      ))}
    </Card>
  );
}
