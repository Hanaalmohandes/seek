import type { Building } from '../types';

export function mapsDirections(latitude: number, longitude: number, building: Building) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) throw new Error('Invalid location');
  const destination = [building.shortName, building.title, 'The British University in Egypt', 'El Shorouk', 'Egypt'].join(', ');
  return 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=' +
    encodeURIComponent(latitude + ',' + longitude) + '&destination=' + encodeURIComponent(destination);
}
