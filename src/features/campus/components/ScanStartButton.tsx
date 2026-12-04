import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { START_POINTS } from '../data/campus';
import { useLocations } from '../hooks/useLocations';
import { readStartCode } from '../utils/qrStart';
import { StartCamera } from './StartCamera';

export function ScanStartButton({ onPicked }: { onPicked?: (id: string) => void }) {
  const { setScannedStartId } = useLocations();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const accepting = useRef(false);
  useEffect(() => () => { accepting.current = false; }, []);
  const read = useCallback((value: string) => {
    if (!accepting.current) return;
    const origin = readStartCode(value, START_POINTS);
    if (!origin) { setError('Unrecognized sign. Scan a Seek gate or building code.'); return; }
    accepting.current = false;
    setScannedStartId(origin.id);
    onPicked?.(origin.id);
    setOpen(false);
  }, [setScannedStartId, onPicked]);
  function close() { accepting.current = false; setOpen(false); }
  return <>
    <AppButton label="Scan starting point" icon="qr-code-outline" variant="secondary"
      onPress={() => { setError(''); accepting.current = true; setOpen(true); }} />
    {open && <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View className="flex-1 items-center justify-center bg-black/60 px-5">
        <View className="w-full max-w-md rounded-3xl bg-white p-5" style={{ maxHeight: '90%' }}>
          <ScrollView contentContainerClassName="gap-4">
            <Text accessibilityRole="header" className="font-heavy text-xl text-navy">Scan a campus sign</Text>
            <StartCamera onRead={read} />
            {!!error && <Text accessibilityLiveRegion="polite" className="font-semibold text-sm text-navy">{error}</Text>}
            <AppButton label="Close scanner" variant="ghost" onPress={close} />
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </>;
}
