import * as Location from 'expo-location';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import type { Building } from '../types';
import { mapsDirections } from '../utils/mapsDirections';

export function LiveDirections({ building }: { building: Building }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function locate() {
    setBusy(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError('Location access is off. Allow it in Settings or choose a campus starting point.');
        return;
      }
      if (!await Location.hasServicesEnabledAsync()) {
        setError('Turn on location services or choose a campus starting point.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUrl(mapsDirections(coords.latitude, coords.longitude, building));
    } catch { setError('Could not find your position. Try again or use a campus starting point.'); }
    finally { setBusy(false); }
  }
  async function open() {
    try { await Linking.openURL(url); }
    catch { setError('Google Maps could not open. Try again or select a campus starting point.'); }
  }
  return <View className="gap-2">
    <Text className="font-body text-sm text-slate">Open Google Maps to share your current position and find a walking route to {building.shortName}. Check the destination pin before starting.</Text>
    <AppButton disabled={busy} label={url ? 'Open walking directions in Google Maps' : busy ? 'Finding your position…' : 'Find my position'}
      icon="locate" onPress={url ? open : locate} />
    {!!error && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-slate">{error}</Text>}
  </View>;
}
