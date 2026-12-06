import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { routes, type SearchParams } from '@/navigation/types';

import { BuildingPlate } from '../components/BuildingPlate';
import { LocationCard } from '../components/LocationCard';
import { ScanStartButton } from '../components/ScanStartButton';
import { START_POINTS } from '../data/campus';
import { ROOMS, searchRooms, type CampusRoom } from '../data/rooms';
import { TypeChips } from '../components/TypeChips';
import { useRecentSearches } from '../hooks/useRecentSearches';
import { searchCampus } from '../utils/search';
import { useLocations } from '../hooks/useLocations';
import type { Building, CampusLocation, LocationType } from '../types';

type SearchRow = { place: CampusLocation; building: Building; room?: CampusRoom };

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<SearchParams>();
  const { buildings, locations, getBuilding, getLocation, scannedStartId } = useLocations();

  const [query, setQuery] = useState(params.q ?? '');

  const [filter, setFilter] = useState<LocationType | null>(null);
  const history = useRecentSearches();
  const withBuilding = (ids: string[]): SearchRow[] =>
    ids.flatMap((id) => {
      const room = ROOMS.find(row => row.id === id);
      const place = getLocation(room?.locationId ?? id);
      const building = place && getBuilding(place.buildingId);
      return place && building ? [{ place, building, room }] : [];
    });
  const recent = withBuilding(history.ids);
  const roomRows = filter ? [] : withBuilding(searchRooms(query).map(room => room.id));
  const results: SearchRow[] = [...roomRows, ...searchCampus(locations, buildings, query, filter)];
  const origin = START_POINTS.find(start => start.id === scannedStartId);
  const showResults = query.trim().length > 0 || filter !== null;

  return (
    <View style={{ paddingTop: insets.top + 8 }} className="flex-1 bg-paper">
      <View className="flex-row items-center gap-3 px-5 pb-4">
        <IconButton icon="arrow-back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace(routes.map())} />
        <Text className="flex-1 font-heavy text-3xl text-navy">Search</Text>
        <Link href={routes.savedRoutes()} asChild><AppButton label="Saved routes" variant="ghost" icon="bookmark-outline" /></Link>
      </View>
      <View className="px-5 pb-4">
        <Input
          value={query}
          onChangeText={setQuery}
          icon="search"
          tone="navy"
          autoCorrect={false}
          returnKeyType="search"
          placeholder="Room code, faculty, lab or building"
          accessibilityLabel="Search places on campus"
        />
      </View>
      <View className="gap-1 px-5 pb-3">
        <ScanStartButton />
        {origin && <Text accessibilityLiveRegion="polite" className="font-semibold text-sm text-navy">Starting from {origin.label}</Text>}
      </View>
      <View className="pb-3"><TypeChips value={filter} onChange={setFilter} /></View>
      {!!history.error && <Text accessibilityLiveRegion="polite" className="px-5 font-body text-sm text-slate">{history.error}</Text>}
      {showResults ? (
        <FlatList
          ListEmptyComponent={<Text className="px-4 py-3 font-body text-slate">No matching places. Try another name or category.</Text>}
          key="results"
          data={results}
          keyExtractor={(r) => r.room?.id ?? r.place.id}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-2 pb-10"
          ListHeaderComponent={
            <Text className="px-4 pb-1 font-body text-sm text-slate">{results.length} {results.length === 1 ? 'result' : 'results'}</Text>
          }
          renderItem={({ item }) => <LocationCard location={item.place} room={item.room} building={item.building} plateTone="navy" onSelect={() => history.record(item.room?.id ?? item.place.id)} />}
        />
      ) : (
        <FlatList
          key="browse"
          data={buildings}
          keyExtractor={(b) => b.id}
          numColumns={2}
          keyboardShouldPersistTaps="handled"
          columnWrapperClassName="gap-3"
          contentContainerClassName="gap-3 px-5 pb-10"
          ListHeaderComponent={<RecentList recent={recent} record={history.record} />}
          renderItem={({ item }) => (
            <View className="flex-1">
              <Link href={routes.building({ id: item.id })} asChild>
                <Card
                  accessibilityLabel={`${item.title}, ${item.shortName}`}
                  className="flex-row items-center gap-3">
                  <BuildingPlate code={item.code} tone="navy" />
                  <View className="flex-1">
                    <Text className="font-semibold text-sm text-navy" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text className="font-body text-xs text-slate" numberOfLines={1}>
                      {item.shortName}
                    </Text>
                  </View>
                </Card>
              </Link>
            </View>
          )}
        />
      )}
    </View>
  );
}

function RecentList({ recent, record }: { record: (id: string) => void; recent: SearchRow[] }) {
  return (
    <View className="gap-1 pb-2">
      <View className="pb-4">
        <Text className="pb-1 font-heavy text-base text-navy">Recent</Text>
        {recent.length === 0 && <Text className="font-body text-sm text-slate">Places you open from Search will appear here.</Text>}
        {recent.map(({ place, building, room }) => (
          <LocationCard key={room?.id ?? place.id} location={place} room={room} building={building} leadingIcon="time-outline" onSelect={() => record(room?.id ?? place.id)} />
        ))}
      </View>
      <Text className="font-heavy text-base text-navy">Browse by building</Text>
    </View>
  );
}
