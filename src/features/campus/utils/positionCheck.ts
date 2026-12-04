export const MAX_READING_AGE_MS = 2 * 60 * 1000;
export const POOR_ACCURACY_METRES = 100;

type Point = { latitude: number; longitude: number };
type Boundary = [number, number][];
export type Reading = Point & { accuracy: number | null; timestamp: number };
export type PositionCheck =
  | { ok: false; error: string }
  | { ok: true; onCampus: boolean; distanceFromCampus: number; warnings: string[] };

export function distanceMetres(a: Point, b: Point) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function insideCampus({ latitude, longitude }: Point, boundary: Boundary) {
  let inside = false;
  for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
    const [yi, xi] = boundary[i];
    const [yj, xj] = boundary[j];
    if ((yi > latitude) !== (yj > latitude) && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToEdge(point: Point, boundary: Boundary) {
  return Math.min(...boundary.map(([latitude, longitude]) => distanceMetres(point, { latitude, longitude })));
}

export function distanceToCampus(point: Point, boundary: Boundary) {
  return insideCampus(point, boundary) ? 0 : distanceToEdge(point, boundary);
}

export function checkPosition(reading: Reading, now: number, boundary: Boundary): PositionCheck {
  const { latitude, longitude, accuracy, timestamp } = reading;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180)
    return { ok: false, error: 'Your phone returned an invalid location. Try again or choose a gate.' };
  if (!Number.isFinite(timestamp) || now - timestamp > MAX_READING_AGE_MS)
    return { ok: false, error: 'Your last known location is out of date. Try again outdoors or choose a gate.' };
  const warnings: string[] = [];
  const vague = accuracy === null || !Number.isFinite(accuracy) || accuracy > POOR_ACCURACY_METRES;
  if (vague)
    warnings.push(accuracy === null || !Number.isFinite(accuracy)
      ? 'Your phone did not report how accurate this location is. Check the starting pin in Google Maps.'
      : `This location is only accurate to about ${Math.ceil(accuracy)} m. Move outdoors and update it, or choose a gate.`);
  const distanceFromCampus = distanceToCampus(reading, boundary);
  const onCampus = distanceFromCampus === 0;
  if (onCampus && vague && accuracy !== null && Number.isFinite(accuracy) && distanceToEdge(reading, boundary) < accuracy)
    warnings.push('You are close to the campus wall, so Seek cannot tell whether you are inside or outside.');
  return { ok: true, onCampus, distanceFromCampus, warnings };
}

