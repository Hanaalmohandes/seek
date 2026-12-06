import type { Building, CampusLocation, LocationType } from '../types';

export function searchCampus(places: CampusLocation[], buildings: Building[], query: string, type: LocationType | null) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const byId = new Map(buildings.map(b => [b.id, b]));
  return places.flatMap(place => {
    const building = byId.get(place.buildingId);
    if (!building || (type && place.type !== type)) return [];
    const text = [place.name, place.type, place.detail, building.title, building.shortName].join(' ').toLowerCase();
    return words.every(word => text.includes(word)) ? [{ place, building }] : [];
  });
}
