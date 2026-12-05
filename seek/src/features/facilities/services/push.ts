import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, dataMode } from '@/services/firebase/firebase';
import { ensureUser } from '@/services/firebase/auth';
// Lazy import prevents Expo Go's unsupported remote notification path from running at startup.
export function pushAvailability() {
  if (Platform.OS === 'web') return 'Open the phone app to enable push notifications.';
  if (Constants.executionEnvironment === 'storeClient')
    return 'Real push notifications need a development build. See START_HERE.md.';
  if (!db || dataMode !== 'firebase') return 'Connect Firebase before enabling announcement notifications.';
  if (!Constants.expoConfig?.extra?.eas?.projectId)
    return 'Add your Expo project ID before enabling notifications.';
  return null;
}
export async function enablePush(language: 'en' | 'ar') {
  const unavailable = pushAvailability();
  if (unavailable) throw new Error(unavailable);
  const N = await import('expo-notifications');
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync('announcements', {
      name: 'Facility announcements',
      importance: N.AndroidImportance.DEFAULT,
    });
  let permission = await N.getPermissionsAsync();
  if (!permission.granted) permission = await N.requestPermissionsAsync();
  const allowed = permission.granted || permission.ios?.status === N.IosAuthorizationStatus.PROVISIONAL;
  if (!allowed)
    throw new Error('Notifications are disabled. You can allow them later in your phone settings.');
  const uid = await ensureUser();
  const token = (
    await N.getExpoPushTokenAsync({
      projectId: Constants.expoConfig!.extra!.eas.projectId,
    })
  ).data;
  await setDoc(doc(db!, 'pushTokens', token), {
    token,
    ownerId: uid,
    enabled: true,
    language,
    updatedAt: serverTimestamp(),
  });
  return token;
}
export async function updatePushLanguage(token: string, language: 'en' | 'ar') {
  if (!db) throw new Error('Firebase is not configured.');
  await ensureUser();
  await setDoc(doc(db, 'pushTokens', token), { language, updatedAt: serverTimestamp() }, { merge: true });
}
export async function disablePush(token: string) {
  if (!db) throw new Error('Firebase is not configured.');
  await ensureUser();
  await setDoc(
    doc(db, 'pushTokens', token),
    { enabled: false, updatedAt: serverTimestamp() },
    { merge: true }
  );
}
export async function listenForPush(onOpen: (id: string) => void, onReceive: (id: string) => void) {
  if (pushAvailability()) return () => {};
  const N = await import('expo-notifications');
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  const seen = new Set<string>();
  function respond(response: import('expo-notifications').NotificationResponse) {
    const request = response.notification.request;
    if (seen.has(request.identifier)) return;
    seen.add(request.identifier);
    const id = request.content.data?.announcementId;
    if (typeof id === 'string') onOpen(id);
  }
  const listener = N.addNotificationResponseReceivedListener(respond);
  const received = N.addNotificationReceivedListener((n) => {
    const id = n.request.content.data?.announcementId;
    if (typeof id === 'string') onReceive(id);
  });
  const last = N.getLastNotificationResponse();
  if (last) {
    respond(last);
    N.clearLastNotificationResponse();
  }
  return () => {
    listener.remove();
    received.remove();
  };
}
