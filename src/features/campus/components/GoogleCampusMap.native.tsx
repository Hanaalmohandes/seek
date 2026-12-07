import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import MapView, { Marker, Polygon, PROVIDER_GOOGLE } from 'react-native-maps';
import { AppButton } from '@/components/ui/AppButton';

import { CAMPUS_BOUNDARY } from '../data/campusBoundary';
import { mapsCampusSearch } from '../utils/mapsDirections';

const campus = {
  latitude: CAMPUS_BOUNDARY.reduce((sum, [lat]) => sum + lat, 0) / CAMPUS_BOUNDARY.length,
  longitude: CAMPUS_BOUNDARY.reduce((sum, [, lon]) => sum + lon, 0) / CAMPUS_BOUNDARY.length,
};
const wall = CAMPUS_BOUNDARY.map(([latitude, longitude]) => ({ latitude, longitude }));

export function GoogleCampusMap() {
  const [open, setOpen] = useState(false);
  const [linkError, setLinkError] = useState('');
  async function openCampus() {
    setLinkError('');
    try {
      await Linking.openURL(mapsCampusSearch());
    } catch {
      setLinkError('Could not open Google Maps. Try again or use the illustrated campus map.');
    }
  }
  const settings = Constants.expoConfig?.extra;
  const googleTiles =
    Platform.OS === 'android'
      ? settings?.androidMapsConfigured === true ||
        Constants.executionEnvironment === ExecutionEnvironment.StoreClient
      : settings?.iosMapsConfigured === true &&
        Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
  const configured = googleTiles || Platform.OS === 'ios';
  return (
    <View className="gap-2 px-5">
      <AppButton
        label={open ? 'Close map' : 'View campus map'}
        variant="secondary"
        icon="map-outline"
        onPress={() => setOpen((value) => !value)}
      />
      {open &&
        (configured ? (
          <MapView
            provider={googleTiles ? PROVIDER_GOOGLE : undefined}
            style={{ height: 160 }}
            initialRegion={{ ...campus, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
          >
            <Polygon coordinates={wall} strokeColor="#C8102E" strokeWidth={2} fillColor="rgba(0,33,71,0.08)" />
            <Marker coordinate={campus} title="British University in Egypt" description="Centre of the campus wall (OpenStreetMap)" />
          </MapView>
        ) : (
          <View className="gap-2">
            <Text className="font-body text-sm text-slate">
              Google map tiles need a development build configured for this phone.
            </Text>
            <AppButton label="Open campus in Google Maps" variant="secondary" onPress={openCampus} />
            {!!linkError && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-slate">{linkError}</Text>}
          </View>
        ))}
    </View>
  );
}
