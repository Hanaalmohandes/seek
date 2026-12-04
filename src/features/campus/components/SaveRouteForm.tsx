import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { Input } from '@/components/ui/Input';
import { savedRoutes, useRouteOwner, useSavedRoutes } from '../hooks/useSavedRoutes';
import { RouteFormError, routeNameError, sameJourney } from '../services/savedRoutes';

export function SaveRouteForm({ from, destination }: { from: string; destination: string }) {
  const owner = useRouteOwner();
  return owner ? <Editor key={JSON.stringify([owner, from, destination])} owner={owner} from={from} destination={destination} />
    : <Text className="font-body text-sm text-slate">Saved routes need a loaded student profile.</Text>;
}

function Editor({ owner, from, destination }: { owner: string; from: string; destination: string }) {
  const { rows, setRows, state, retry } = useSavedRoutes(owner);
  const existing = rows.find(row => sameJourney(row, { from, destination }));
  const [name, setName] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  async function submit() {
    if (writing.current || name === null) return;
    const invalid = routeNameError(name);
    if (invalid) { setMessage(invalid); return; }
    writing.current = true;
    setPending(true);
    try {
      setRows(await savedRoutes.save(owner, { from, destination, name }));
      setName(null); setMessage('Route saved. Open Saved routes in Search to find it.');
    } catch (err) {
      setMessage(err instanceof RouteFormError ? err.message : 'Could not save this route. Your entry is still here. Try again.');
    } finally { writing.current = false; setPending(false); }
  }
  if (state === 'error') return <AppButton label="Reload saved routes" variant="secondary" onPress={retry} />;
  return <View className="gap-2">
    {name === null ? <AppButton label={existing ? 'Edit route name' : 'Save this route'} icon="bookmark-outline"
      variant="secondary" disabled={state === 'loading'}
      onPress={() => { setMessage(''); setName(existing?.name ?? ''); }} /> : <>
      <Text className="font-semibold text-navy">Route name</Text>
      <Input accessibilityLabel="Route name" placeholder="Morning class" editable={!pending} value={name}
        onChangeText={text => { setName(text); setMessage(''); }} returnKeyType="done" onSubmitEditing={() => void submit()} />
      <AppButton label={pending ? 'Saving…' : 'Save route'} disabled={pending} onPress={() => void submit()} />
      <AppButton label="Cancel" variant="ghost" disabled={pending} onPress={() => { setName(null); setMessage(''); }} />
    </>}
    {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-navy">{message}</Text>}
  </View>;
}
