import { useState } from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
export function GoogleCampusMap() {
  const [open, setOpen] = useState(false);
  if (!key) return null;
  const query = new URLSearchParams({ key, q: 'The British University in Egypt, El Sherouk, Cairo' });
  return (
    <View className="gap-2">
      <AppButton
        variant="secondary"
        label={open ? 'Close Google map' : 'View campus on Google Maps'}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <iframe
          title="British University in Egypt campus map"
          referrerPolicy="strict-origin-when-cross-origin"
          src={'https://www.google.com/maps/embed/v1/place?' + query}
          style={{ width: '100%', height: 250, border: 0 }}
        />
      )}
    </View>
  );
}
