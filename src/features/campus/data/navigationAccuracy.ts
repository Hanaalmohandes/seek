export const CAMPUS_DIRECTORY_SOURCE = 'https://www.bue.edu.eg/administrative-departments/estates-and-facilities-bue';
export const DIRECTORY_CHECKED_ON = '2026-12-04';
export const ROUTE_SCALE_VERIFIED = false;
export type VerifiedEntrance = { latitude: number; longitude: number; placeId?: string; source: string; checkedOn: string };
export const VERIFIED_ENTRANCES: Record<string, VerifiedEntrance> = {};
