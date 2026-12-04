import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { useCatalog } from '../hooks/useCatalog';
export function CatalogStatus() {
  const { loading, error, mode, reload } = useCatalog();
  return <View className="gap-2 mb-3">
    <Text accessibilityLiveRegion="polite" className="font-body text-xs text-slate">{loading ? 'Loading campus updates…' : error ?? (mode === 'live' ? 'Connected to campus updates' : 'Offline campus catalog')}</Text>
    {!!error && <AppButton label="Retry campus updates" variant="ghost" onPress={reload} />}
  </View>;
}
