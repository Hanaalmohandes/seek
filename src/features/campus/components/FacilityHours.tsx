import { Text, View } from 'react-native';
import { useCatalog } from '@/features/facilities';
import { CatalogStatus } from '@/features/facilities/components/CatalogStatus';
export function FacilityHours({ locationIds }: { locationIds: string[] }) {
  const { facilities } = useCatalog();
  const rows = facilities.filter(row => locationIds.includes(row.locationId));
  return <View className="gap-2">
    <Text className="font-heavy text-lg text-navy">Facility hours</Text><CatalogStatus />
    {rows.length ? rows.map(row => <View key={row.id}><Text className="font-semibold text-base text-navy">{row.name}</Text><Text className="font-body text-sm text-slate">{row.hours}</Text></View>) : <Text className="font-body text-sm text-slate">No hours listed for this building.</Text>}
  </View>;
}
