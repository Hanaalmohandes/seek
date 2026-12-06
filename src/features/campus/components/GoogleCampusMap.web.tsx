import { useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';

const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
const place = 'The British University in Egypt, El Shorouk, Egypt';

export function GoogleCampusMap() {
  const [open, setOpen] = useState(false);
  return <View className="gap-2 px-5">
    <AppButton label={open ? 'Close Google map' : 'View campus on Google Maps'} variant="secondary"
      icon="map-outline" onPress={() => setOpen(value => !value)} />
    {open && (key ? <iframe title="Google map of the BUE campus" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ width: '100%', height: 170, border: 0 }}
      src={'https://www.google.com/maps/embed/v1/place?' + new URLSearchParams({ key, q: place })} />
      : <View className="gap-2">
          <Text className="font-body text-sm text-slate">The embedded Google map needs a configured Maps Embed key.</Text>
          <a href={'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: place })}
            target="_blank" rel="noreferrer">Open campus in Google Maps</a>
        </View>)}
  </View>;
}
