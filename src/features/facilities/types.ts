export type Category = 'All' | 'Library' | 'Cafeteria' | 'Clinic' | 'Labs' | 'Services';
export const amenities = ['Quiet', 'Power sockets', 'Wi-Fi', 'Group tables'] as const;
export type Amenity = (typeof amenities)[number];
export type Facility = {
  id: string;
  name: string;
  category: Category;
  building: string;
  locationId: string;
  description: string;
  hours: string;
  amenities?: Amenity[];
  services: string[];
};
export type Notice = {
  id: string;
  facilityId: string;
  type: 'Maintenance' | 'Closure' | 'Hours';
  date: string;
  closureStart?: string;
  closureEnd?: string;
  en: { title: string; body: string };
  ar: { title: string; body: string };
};
