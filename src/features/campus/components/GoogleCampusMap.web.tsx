import { useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';

import { CAMPUS_BOUNDARY } from '../data/campusBoundary';

const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
const place = 'The British University in Egypt, El Shorouk, Egypt';

const lats = CAMPUS_BOUNDARY.map(([lat]) => lat);
const lons = CAMPUS_BOUNDARY.map(([, lon]) => lon);
const pad = 0.002;
const bbox = [Math.min(...lons) - pad, Math.min(...lats) - pad, Math.max(...lons) + pad, Math.max(...lats) + pad].join(',');
const centre = `${(Math.min(...lats) + Math.max(...lats)) / 2},${(Math.min(...lons) + Math.max(...lons)) / 2}`;

export function GoogleCampusMap() {
  const [open, setOpen] = useState(false);
  return <View className="gap-2 px-5">
    <AppButton label={open ? 'Close map' : 'View campus map'} variant="secondary"
      icon="map-outline" onPress={() => setOpen(value => !value)} />
    {open && (key ? <iframe title="Google map of the BUE campus" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ width: '100%', height: 220, border: 0 }}
      src={'https://www.google.com/maps/embed/v1/place?' + new URLSearchParams({ key, q: place })} />
      : <View className="gap-2">
          <iframe title="OpenStreetMap of the BUE campus" style={{ width: '100%', height: 220, border: 0 }}
            src={'https://www.openstreetmap.org/export/embed.html?' + new URLSearchParams({ bbox, layer: 'mapnik', marker: centre })} />
          <Text className="font-body text-xs text-slate">Map © OpenStreetMap contributors. Walking routes are not shown here.</Text>
          <a href={'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: place })}
            target="_blank" rel="noreferrer">Open campus in Google Maps</a>
        </View>)}
  </View>;
}
