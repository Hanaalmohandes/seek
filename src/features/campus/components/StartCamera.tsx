import { useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';

export function StartCamera({ onRead }: { onRead: (text: string) => void }) {
  const [permission, request] = useCameraPermissions();
  const [cameraError, setCameraError] = useState(false);
  if (cameraError) return <Text>Could not open the camera. Choose a starting point in Directions.</Text>;
  if (!permission?.granted) return <View className="gap-3">
    <Text className="font-body text-base text-slate">{permission?.canAskAgain === false
      ? 'Allow camera access in Settings or choose a starting point in Directions.'
      : 'Allow camera access to scan a campus sign.'}</Text>
    {permission?.canAskAgain !== false && <AppButton label="Allow camera" onPress={() => void request().catch(() => setCameraError(true))} />}
  </View>;
  return <CameraView style={{ height: 250, width: '100%' }} facing="back"
    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
    onMountError={() => setCameraError(true)} onBarcodeScanned={event => onRead(event.data)} />;
}
