const tokenPattern = /^(Expo|Exponent)PushToken\[[-a-zA-Z0-9_]+\]$/;

export function isExpoPushToken(value: unknown): value is string {
  return typeof value === 'string' && value.length < 256 && tokenPattern.test(value);
}

export function announcementTarget(data: unknown): { announcementId: string; facilityId?: string } | null {
  if (!data || typeof data !== 'object') return null;
  const { announcementId, facilityId } = data as Record<string, unknown>;
  if (typeof announcementId !== 'string' || !announcementId) return null;
  return typeof facilityId === 'string' && facilityId ? { announcementId, facilityId } : { announcementId };
}

export type PushSetup = { web: boolean; expoGo: boolean; firebase: boolean; projectId?: string };

export function pushUnavailableReason(setup: PushSetup): string | null {
  if (setup.web) return 'Announcement alerts work in the phone app, not in a browser.';
  if (setup.expoGo) return 'Announcement alerts need an installed development build. Expo Go cannot receive them.';
  if (!setup.firebase) return 'Announcement alerts need the Firebase connection. Start the app with start.sh or add the Firebase settings.';
  if (!setup.projectId) return 'Announcement alerts need an EAS project ID (EAS_PROJECT_ID).';
  return null;
}
