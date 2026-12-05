import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { AppButton } from '@/components/ui/AppButton';

const campus = { latitude: 30.1187069, longitude: 31.6104406 };

export function GoogleCampusMap() {
  const [open, setOpen] = useState(false);
  const settings = Constants.expoConfig?.extra;
  const configured =
    Platform.OS === 'android'
      ? settings?.androidMapsConfigured === true ||
        Constants.executionEnvironment === ExecutionEnvironment.StoreClient
      : settings?.iosMapsConfigured === true &&
        Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
  return (
    <View className="gap-2 px-5">
      <AppButton
        label={open ? 'Close Google map' : 'View campus on Google Maps'}
        variant="secondary"
        icon="map-outline"
        onPress={() => setOpen((value) => !value)}
      />
      {open &&
        (configured ? (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={{ height: 160 }}
            initialRegion={{ ...campus, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
          >
            <Marker coordinate={campus} title="British University in Egypt" />
          </MapView>
        ) : (
          <Text className="font-body text-sm text-slate">
            Google map tiles need a development build configured for this phone.
          </Text>
        ))}
    </View>
  );
}
