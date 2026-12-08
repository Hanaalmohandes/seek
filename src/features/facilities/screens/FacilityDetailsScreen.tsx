import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { usePersonalHub } from '@/features/personal-hub';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { routes } from '@/navigation/types';
import { useCatalog } from '../hooks/useCatalog';
import { CatalogStatus } from '../components/CatalogStatus';
import { Alternatives } from '../components/Alternatives';
import { CrowdCard } from '../components/CrowdCard';
import { VisitPlanner } from '../components/VisitPlanner';
import { availability } from '../availability';
import { useCampusNow } from '../components/useCampusNow';
import { ReportIssue } from '../components/ReportIssue';
import { GoogleCampusMap } from '@/features/campus/components/GoogleCampusMap';
import { LOCATIONS, floorLabel } from '@/features/campus/data/locations';

export default function FacilityDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useCampusNow();
  const insets = useSafeAreaInsets();
  const { facilities, announcements, loading, mode } = useCatalog();
  const { favoriteIds, toggleFavorite, savingFavorites } = usePersonalHub();
  const [favoriteError, setFavoriteError] = useState('');
  const facility = facilities.find((f) => f.id === id);
  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{ paddingTop: insets.top + 8, padding: 20, gap: 18, paddingBottom: 40 }}
    >
      <AppButton
        label="Back to facilities"
        variant="ghost"
        icon="arrow-back"
        onPress={() => router.replace('/facilities')}
      />
      <CatalogStatus />
      {!facility && loading ? null : !facility ? (
        <Card className="gap-2">
          <Text className="font-heavy text-xl text-navy">Facility not found</Text>
          <Text className="font-body text-slate">Return to the list and choose a facility.</Text>
        </Card>
      ) : (
        <>
          <View className="rounded-lg bg-navy p-6">
            <Text className="font-semibold text-sm text-gold">{facility.category.toUpperCase()}</Text>
            <Text className="mt-3 font-heavy text-3xl text-white">{facility.name}</Text>
            <Text className="mt-3 font-body text-base text-white">{facility.description}</Text>
          </View>
          {LOCATIONS.some((l) => l.id === facility.locationId) && (
            <AppButton
              label={favoriteIds.includes(facility.locationId) ? 'Remove from favourites' : 'Save to favourites'}
              icon={favoriteIds.includes(facility.locationId) ? 'bookmark' : 'bookmark-outline'}
              variant="secondary"
              disabled={savingFavorites}
              onPress={() => {
                setFavoriteError('');
                toggleFavorite(facility.locationId).catch(() => setFavoriteError('Favourites could not be saved. Please try again.'));
              }}
            />
          )}
          {!!favoriteError && <Text className="font-body text-sm text-danger">{favoriteError}</Text>}
          <Text className="font-body text-xs text-slate">Verify opening hours with the university before travelling.</Text>
          <VisitPlanner key={'planner-' + facility.id} facility={facility} notices={announcements} now={now} />
          <Card className="gap-3">
            <Text className="font-heavy text-lg text-navy">Location</Text>
            <Text className="font-body text-base text-slate">
              {[
                facility.building,
                floorLabel(LOCATIONS.find((l) => l.id === facility.locationId)?.floor ?? null),
                'BUE campus',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <AppButton
              label="Get directions"
              icon="navigate-outline"
              onPress={() => router.push(routes.directions({ id: facility.locationId }))}
            />
            <GoogleCampusMap />
          </Card>
          <Card className="gap-2">
            <Text className="font-heavy text-lg text-navy">Opening hours</Text>
            <Text className="font-body text-base text-slate">{facility.hours} · Cairo time</Text>
            <Text className="font-semibold text-navy">
              {availability(facility, announcements, now).label}
            </Text>
          </Card>
          <Card className="gap-3">
            <Text className="font-heavy text-lg text-navy">Services</Text>
            {facility.services.map((s) => (
              <Text key={s} className="font-body text-base text-slate">
                • {s}
              </Text>
            ))}
          </Card>
          <AppButton
            label={`Facility announcements (${announcements.filter((a) => a.facilityId === id).length})`}
            variant="secondary"
            icon="notifications-outline"
            onPress={() => router.push({ pathname: '/announcements', params: { facilityId: id } })}
          />
          {!!facility.amenities?.length && (
            <Card className="gap-2">
              <Text className="font-heavy text-lg text-navy">Study amenities</Text>
              <Text className="font-body text-slate">{facility.amenities.join(' · ')}</Text>
            </Card>
          )}
          <Alternatives facility={facility} facilities={facilities} notices={announcements} now={now} />
          <CrowdCard key={'crowd-' + facility.id} facilityId={facility.id} live={mode === 'live'} />
          <ReportIssue key={'report-' + facility.id} facilityId={facility.id} />
        </>
      )}
    </ScrollView>
  );
}
