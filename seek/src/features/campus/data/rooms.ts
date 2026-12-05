// Room codes and parent locations used by the project's sample academic timetable.
export const ROOMS = [
  { id: 'room-h-201', code: 'H-201', locationId: 'ics' },
  { id: 'room-h-104', code: 'H-104', locationId: 'ics' },
  { id: 'room-h-105', code: 'H-105', locationId: 'ics' },
  { id: 'room-h-302', code: 'H-302', locationId: 'ics' },
  { id: 'room-h-lab-1', code: 'H Lab 1', locationId: 'ics' },
  { id: 'room-h-lab-3', code: 'H Lab 3', locationId: 'ics' },
  { id: 'room-a-lab-2', code: 'A-Lab 2', locationId: 'eng-labs' },
  { id: 'room-g-105', code: 'G-105', locationId: 'baeps' },
];
export type CampusRoom = (typeof ROOMS)[number];

function normalized(code: string) {
  return code.trim().toUpperCase().replace(/[\s\-–—]+/g, '');
}

export function searchRooms(query: string) {
  const key = normalized(query);
  return key.length ? ROOMS.filter(room => normalized(room.code).startsWith(key)) : [];
}
