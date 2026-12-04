import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { routes } from '@/navigation/types';
import { START_POINTS } from '../data/campus';
import { ROOMS } from '../data/rooms';
import { useLocations } from '../hooks/useLocations';
import { savedRoutes, useRouteOwner, useSavedRoutes } from '../hooks/useSavedRoutes';
import type { SavedRoute } from '../services/savedRoutes';

export default function SavedRoutesScreen() {
  const insets = useSafeAreaInsets();
  const owner = useRouteOwner();
  return <ScrollView className="flex-1 bg-paper" contentContainerStyle={{padding: 20, paddingTop: insets.top + 8, gap: 16}}>
    <AppButton label="Back to search" variant="ghost" icon="arrow-back" onPress={() => router.canGoBack() ? router.back() : router.replace(routes.search())} />
    <Text className="font-heavy text-3xl text-navy">Saved routes</Text>
    {owner ? <RouteList owner={owner} key={owner} /> : <Text>Saved routes need a loaded student profile.</Text>}
  </ScrollView>;
}

function RouteList({ owner }: { owner: string }) {
  const { getBuilding, getLocation } = useLocations();
  const { rows, setRows, state, retry } = useSavedRoutes(owner);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  async function remove(row: SavedRoute) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try { setRows(await savedRoutes.remove(owner, row)); setMessage('Route removed.'); }
    catch { setMessage('Could not remove this route. Try again.'); }
    finally { writing.current = false; setBusy(false); }
  }
  if (state === 'loading') return <Text>Loading saved routes…</Text>;
  if (state === 'error') return <View className="gap-2"><Text>Could not read your saved routes.</Text><AppButton label="Retry" onPress={retry} /></View>;
  return <>
    {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-navy">{message}</Text>}
    {!rows.length && <Text className="font-body text-slate">Open directions to a place and choose Save this route.</Text>}
    {rows.map(row => {
      const start = row.from === 'gps' ? 'Current location' : START_POINTS.find(s => s.id === row.from)?.label;
      const dest = ROOMS.find(r => r.id === row.destination)?.code ?? getLocation(row.destination)?.name ?? getBuilding(row.destination)?.title;
      return <Card key={JSON.stringify([row.from, row.destination])} className="gap-2">
        <Text className="font-heavy text-lg text-navy">{row.name}</Text>
        <Text className="font-body text-slate">{start && dest ? start + ' → ' + dest : 'This route is no longer in the campus directory.'}</Text>
        {start && dest && <AppButton label="Open route" icon="walk" onPress={() => router.push(routes.directions({ id: row.destination, from: row.from }))} />}
        <AppButton label="Remove route" variant="ghost" disabled={busy} onPress={() => void remove(row)} />
      </Card>;
    })}
  </>;
}
