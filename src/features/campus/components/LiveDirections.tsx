import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';

import { CAMPUS_BOUNDARY } from '../data/campusBoundary';
import { VERIFIED_ENTRANCES } from '../data/navigationAccuracy';
import type { Building } from '../types';
import { mapsCampusSearch, mapsToCampus, mapsToEntrance } from '../utils/mapsDirections';
import { checkPosition } from '../utils/positionCheck';

type Found = { url: string | null; onCampus: boolean; distance: number; accuracy: number | null; warnings: string[] };

export function LiveDirections({ building }: { building: Building }) {
  const entrance = VERIFIED_ENTRANCES[building.id];
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(true);
  const requesting = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);

  const locate = useCallback(async () => {
    if (requesting.current) return;
    requesting.current = true; setBusy(true); setError(''); setFound(null);
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Location access is off. Allow location for Seek in your browser or phone settings, then try again.');
      if (!await Location.hasServicesEnabledAsync()) throw new Error('Turn on location services and try again.');
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('Finding your location took too long. Move outdoors or choose a gate as the starting point.')), 15000); }),
      ]);
      if (!active.current) return;
      const { latitude, longitude, accuracy } = position.coords;
      const check = checkPosition({ latitude, longitude, accuracy: accuracy ?? null, timestamp: position.timestamp }, Date.now(), CAMPUS_BOUNDARY);
      if (!check.ok) throw new Error(check.error);
      const url = entrance ? mapsToEntrance(latitude, longitude, entrance) : check.onCampus ? null : mapsToCampus(latitude, longitude);
      setFound({ url, onCampus: check.onCampus, distance: check.distanceFromCampus, accuracy: accuracy ?? null, warnings: check.warnings });
    } catch (err) {
      if (active.current) setError(err instanceof Error ? err.message : 'Could not find your position. Try again or choose a gate.');
    } finally {
      clearTimeout(timeout); requesting.current = false;
      if (active.current) setBusy(false);
    }
  }, [entrance]);
  useEffect(() => { void locate(); }, [locate]);

  async function open(target: string) {
    try { await Linking.openURL(target); }
    catch { if (active.current) setError('Google Maps could not open. Please try again.'); }
  }

  const where = !found ? '' : found.onCampus
    ? 'You are inside the campus wall.'
    : `You are about ${found.distance < 1000 ? Math.round(found.distance) + ' m' : (found.distance / 1000).toFixed(1) + ' km'} outside the campus wall.`;

  return <View className="gap-3 rounded-2xl border border-line p-4">
    <Text className="font-heavy text-lg text-navy">Walk from my current location</Text>
    <Text className="font-body text-sm text-slate">Seek checks your position against the campus wall from OpenStreetMap. Google Maps has no walking paths between BUE buildings, so it is used only to reach campus or a verified entrance. Opening a route shares your position with Google.</Text>
    <AppButton disabled={busy} label={busy ? 'Finding your location…' : found ? 'Update my location' : 'Use my current location'} icon="locate" onPress={() => void locate()} />
    {found && <>
      <Text accessibilityLiveRegion="polite" className="font-semibold text-sm text-navy">
        {where}{found.accuracy === null ? '' : ' Accuracy about ±' + Math.ceil(found.accuracy) + ' m.'}
      </Text>
      {found.warnings.map(warning => <Text key={warning} className="font-body text-sm text-danger">{warning}</Text>)}
      {found.url ? <>
        <AppButton label={entrance ? 'Open walking route to the entrance' : 'Open walking route to campus'} icon="walk" onPress={() => void open(found.url!)} />
        {!entrance && <Text className="font-body text-sm text-slate">Google Maps takes you to the university. Once inside, choose the gate you came through to see the campus diagram to {building.title}.</Text>}
      </> : <Text className="font-body text-sm text-slate">The entrance to {building.title} has no verified pin yet. Choose the gate you came through, or scan the nearest campus sign, to see the campus diagram.</Text>}
    </>}
    <AppButton label="Show BUE in Google Maps" variant="ghost" onPress={() => void open(mapsCampusSearch())} />
    {!!error && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{error}</Text>}
  </View>;
}
