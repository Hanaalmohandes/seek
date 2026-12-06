import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

import { LinkPressable } from '@/components/ui/LinkPressable';
import { routes } from '@/navigation/types';
import { C } from '@/theme/tokens';

import { floorLabel, TYPE_META } from '../data/locations';
import type { Building, CampusLocation } from '../types';
import type { CampusRoom } from '../data/rooms';
import { useLocations } from '../hooks/useLocations';
import { BuildingPlate } from './BuildingPlate';

type Props = {
  room?: CampusRoom;
  onSelect?: () => void;
  location: CampusLocation;
  building: Building;
  plateTone?: 'accent' | 'navy';
  leadingIcon?: keyof typeof Ionicons.glyphMap;
};

export function whereIs(location: CampusLocation, building: Building) {
  const floor = floorLabel(location.floor);
  const label = floor ? `${building.title}, ${floor}` : building.title;
  return location.buildingVerified ? label : label + ' · location unverified';
}

export function LocationCard({ location, building, leadingIcon, plateTone, onSelect, room }: Props) {
  const { scannedStartId } = useLocations();
  const name = room?.code ?? location.name;
  const where = room ? building.title : whereIs(location, building);
  return (
    <Link href={routes.directions({ id: room?.id ?? location.id, from: scannedStartId })} onPress={onSelect} asChild>
      <LinkPressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${where}`}
        className="flex-row items-center gap-3.5 rounded-2xl px-3 py-3 active:bg-apricot/40">
        {leadingIcon ? (
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-ground">
            <Ionicons name={leadingIcon} size={18} color={C.slate} />
          </View>
        ) : (
          <BuildingPlate code={building.code} tone={plateTone} />
        )}
        <View className="flex-1">
          <Text className="font-semibold text-base text-navy" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-body text-sm text-slate" numberOfLines={1}>
            {where}
          </Text>
        </View>
        <Ionicons
          name={TYPE_META[location.type].icon as keyof typeof Ionicons.glyphMap}
          size={18}
          color={C.slate}
        />
      </LinkPressable>
    </Link>
  );
}
