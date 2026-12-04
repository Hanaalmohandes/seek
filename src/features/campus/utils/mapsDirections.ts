type Entrance = { latitude: number; longitude: number; placeId?: string; source: string; checkedOn: string };

export const CAMPUS_PLACE = 'The British University in Egypt, El Shorouk, Egypt';

function valid(latitude: number, longitude: number) {
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

function walking(origin: string, destination: Record<string, string>) {
  return 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', origin, ...destination, travelmode: 'walking' });
}

export function mapsToCampus(latitude: number, longitude: number) {
  if (!valid(latitude, longitude)) throw new Error('Invalid location');
  return walking(latitude + ',' + longitude, { destination: CAMPUS_PLACE });
}

export function mapsToEntrance(latitude: number, longitude: number, entrance: Entrance) {
  if (!valid(latitude, longitude)) throw new Error('Invalid location');
  if (!entrance.source || !entrance.checkedOn || !valid(entrance.latitude, entrance.longitude)) throw new Error('The saved entrance pin is invalid.');
  return walking(latitude + ',' + longitude, {
    destination: entrance.latitude + ',' + entrance.longitude,
    ...(entrance.placeId ? { destination_place_id: entrance.placeId } : {}),
  });
}

export function mapsCampusSearch() {
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: CAMPUS_PLACE });
}
