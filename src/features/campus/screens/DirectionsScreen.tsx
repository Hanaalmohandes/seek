import { ROUTE_SCALE_VERIFIED } from '../data/navigationAccuracy';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { usePersonalHub } from '@/features/personal-hub/hooks/usePersonalHub';
import { routes, type DirectionsParams } from '@/navigation/types';
import { colors } from '@/theme/tokens';

import { BuildingPlate } from '../components/BuildingPlate';
import { CampusMap } from '../components/CampusMap';
import { whereIs } from '../components/LocationCard';
import { SaveRouteForm } from '../components/SaveRouteForm';
import { ScanStartButton } from '../components/ScanStartButton';
import { ROOMS } from '../data/rooms';
import { LiveDirections } from '../components/LiveDirections';
import { EDGES, METRES_PER_UNIT, NODES, START_POINTS } from '../data/campus';
import { walkingRoute } from '../utils/walkingRoute';
import { useLocations } from '../hooks/useLocations';

export default function DirectionsScreen() {
  const insets = useSafeAreaInsets();
  const { id, from } = useLocalSearchParams<DirectionsParams>();
  const { getLocation, getBuilding, scannedStartId } = useLocations();
  const { favoriteIds, toggleFavorite, savingFavorites, favoritesError } = usePersonalHub();
  const startId = from && (from === 'gps' || START_POINTS.some(s => s.id === from)) ? from : scannedStartId ?? 'gate-1';

  const changeStart = useCallback((id: string) => {
    router.setParams({ from: id });
  }, []);

  const room = ROOMS.find(row => row.id === id);
  const place = getLocation(room?.locationId ?? id);
  const building = getBuilding(place?.buildingId ?? id);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(routes.search());
  }

  if (!building) {
    return (
      <View style={{ paddingTop: insets.top + 8 }} className="flex-1 bg-paper px-5">
        <IconButton icon="arrow-back" label="Go back" onPress={goBack} />
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-apricot">
            <Ionicons name="help" size={30} color={colors.navy} />
          </View>
          <Text className="text-center font-heavy text-xl text-navy">This place isn’t on the map</Text>
          <Text className="text-center font-body text-sm text-slate">
            It may have been renamed or removed. Search again to pick another place.
          </Text>
          <View className="mt-2">
            <AppButton label="Search places" icon="search" onPress={() => router.replace(routes.search())} />
          </View>
        </View>
      </View>
    );
  }

  const title = room?.code ?? place?.name ?? building.title;
  const start = START_POINTS.find(s => s.id === startId);
  const route = start ? walkingRoute(start, building, NODES, EDGES, METRES_PER_UNIT) : null;

  return (
    <View className="flex-1 bg-paper">
      <View style={{ height: '38%' }} className="bg-ground pb-6">
        <CampusMap selectedBuildingId={building.id} route={route?.points} />
        <View style={{ top: insets.top + 8 }} className="absolute left-5">
          <IconButton icon="arrow-back" label="Go back" onPress={goBack} />
        </View>
      </View>
      <ScrollView
        className="flex-1 rounded-t-3xl border-t border-line bg-white"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        contentContainerClassName="gap-5 px-5 pt-6">
        <Text className="font-semibold text-sm text-navy">{start ? 'A: ' + start.label + '  →  B: ' + building.title : 'Campus diagram · GPS gets you to campus'}</Text>
        <View className="flex-row items-center gap-4">
          <BuildingPlate code={building.code} size="md" />
          <View className="flex-1">
            <Text className="font-heavy text-xl text-navy">{title}</Text>
            <Text className="font-body text-sm text-slate">
              {room ? building.title + ' · Building entrance preview; indoor room not surveyed' : place ? whereIs(place, building) : building.description}
            </Text>
          </View>
          {place && !room && (
            <IconButton
              icon={favoriteIds.includes(place.id) ? 'bookmark' : 'bookmark-outline'}
              label={favoriteIds.includes(place.id) ? 'Remove ' + place.name + ' from favourites' : 'Add ' + place.name + ' to favourites'}
              onPress={() => { if (!savingFavorites) void toggleFavorite(place.id); }}
            />
          )}
        </View>
        {!!favoritesError && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-red-700">{favoritesError}</Text>}
        <View className="gap-2">
          <Text className="font-semibold text-sm text-slate">{start ? 'Starting from ' + start.label : 'Starting from current location'}</Text>
          <ScanStartButton onPicked={changeStart} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            <Chip label="Current location" selected={startId === 'gps'} onPress={() => changeStart('gps')} />
            {START_POINTS.map((s) => {
              const active = s.id === startId;
              return <Chip key={s.id} label={s.label} selected={active} onPress={() => changeStart(s.id)} />;
            })}
          </ScrollView>
        </View>
        {startId === 'gps' && <LiveDirections key={building.id} building={building} />}
        {start && <Text className="font-body text-sm text-slate">Google Maps has no walking paths inside BUE, so Seek does not send gate routes there. Use the diagram below with campus signs.</Text>}
        {place && !place.buildingVerified && <Text className="font-body text-sm text-danger">This place’s building assignment has not been confirmed in the public university directory. Check with campus staff before following the preview.</Text>}
        {route && <View className="gap-2 rounded-2xl bg-navy px-5 py-4">
          <View className="flex-row items-end gap-3">
            <Text className="font-heavy text-4xl text-white" style={{ includeFontPadding: false }}>
              {ROUTE_SCALE_VERIFIED ? route.minutes + ' min' : 'Campus diagram'}
            </Text>
            <Text className="pb-1 font-body text-base text-white">{ROUTE_SCALE_VERIFIED ? route.metres + ' m walk' : 'A → B'}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Ionicons name="walk" size={14} color={colors.apricot} />
            <Text className="font-body text-xs text-apricot">Schematic only. Entrances, gate access and paths are not field-verified.</Text>
          </View>
        </View>}

        <Text className="font-body text-sm text-slate">A selected origin or QR sign sets a starting point; this diagram does not track your movement. Follow campus signs and check access with university staff.</Text>

        <SaveRouteForm from={startId} destination={id} />
        <View>
          {start && !route && <Text>No campus path is available from this starting point.</Text>}
          {route?.steps.map((step, i) => {
            const last = i === route.steps.length - 1;
            return (
              <View key={`${i}-${step.instruction}`} className="flex-row gap-4">
                <View className="items-center">
                  <View
                    className={`h-8 w-8 items-center justify-center rounded-full ${last ? 'bg-gold' : 'bg-navy'}`}>
                    {last ? (
                      <Ionicons name="flag" size={15} color={colors.surface} />
                    ) : (
                      <Text className="font-heavy text-sm text-white">{i + 1}</Text>
                    )}
                  </View>
                  {!last && <View className="w-0.5 flex-1 bg-line" />}
                </View>
                <View className={`flex-1 pt-1 ${last ? '' : 'pb-5'}`}>
                  <Text className="font-semibold text-base text-navy">{step.instruction}</Text>
                  {ROUTE_SCALE_VERIFIED && step.metres > 0 && <Text className="font-body text-sm text-slate">{step.metres} m</Text>}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
