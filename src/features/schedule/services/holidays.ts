const CALENDAR_ID = 'en.eg.official#holiday@group.v.calendar.google.com';

export type Holiday = { id: string; name: string; date: string };
export type HolidayFailure = 'no-key' | 'offline' | 'api';

type CalendarItem = { id: string; summary?: string; start?: { date?: string; dateTime?: string } };

export function toHolidayFailure(error: unknown): HolidayFailure {
  const kind = error instanceof Error ? error.message : '';
  return kind === 'no-key' || kind === 'offline' ? kind : 'api';
}

export async function fetchUpcomingHolidays(
  limit = 3,
  apiKey = process.env.EXPO_PUBLIC_GOOGLE_API_KEY,
  request: typeof fetch = fetch,
  now = new Date(),
): Promise<Holiday[]> {
  if (!apiKey) throw new Error('no-key');
  const params = new URLSearchParams({
    key: apiKey,
    timeMin: now.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(limit),
  });
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CALENDAR_ID)}/events?${params}`;
  let response: Response;
  try {
    response = await request(url);
  } catch {
    throw new Error('offline');
  }
  if (!response.ok) throw new Error('api');
  const body: { items?: CalendarItem[] } = await response.json();
  return (body.items ?? []).map((item) => ({
    id: item.id,
    name: item.summary ?? 'Holiday',
    date: item.start?.date ?? item.start?.dateTime?.slice(0, 10) ?? '',
  }));
}
