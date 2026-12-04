import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';

import { catalogConfigured, catalogSession } from './catalog';
import { announcementTarget, isExpoPushToken, pushUnavailableReason } from './pushPayload';

const TOKEN_KEY = 'seek:push:announcements';
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;

export function pushUnavailable() {
  return pushUnavailableReason({
    web: Platform.OS === 'web',
    expoGo: Constants.executionEnvironment === ExecutionEnvironment.StoreClient,
    firebase: catalogConfigured,
    projectId,
  });
}

export async function savedPushToken() {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  return isExpoPushToken(token) ? token : null;
}

async function writeToken(token: string, enabled: boolean) {
  const { auth, db } = await catalogSession();
  if (!auth.currentUser) throw new Error('Could not connect to campus updates.');
  await setDoc(doc(db, 'pushTokens', token), { token, ownerId: auth.currentUser.uid, enabled, language: 'en', updatedAt: serverTimestamp() });
}

export async function enableAnnouncementAlerts() {
  const reason = pushUnavailable();
  if (reason) throw new Error(reason);
  const N = await import('expo-notifications');
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync('announcements', { name: 'Facility announcements', importance: N.AndroidImportance.DEFAULT });
  let permission = await N.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await N.requestPermissionsAsync();
  const allowed = permission.granted || permission.ios?.status === N.IosAuthorizationStatus.PROVISIONAL;
  if (!allowed) throw new Error('Notifications are turned off for Seek. Allow them in your phone settings, then try again.');
  const token = (await N.getExpoPushTokenAsync({ projectId })).data;
  if (!isExpoPushToken(token)) throw new Error('This phone returned an unexpected notification token.');
  await writeToken(token, true);
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return token;
}

export async function disableAnnouncementAlerts(token: string) {
  await writeToken(token, false);
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function listenForAnnouncementTaps(onOpen: (target: { announcementId: string; facilityId?: string }) => void) {
  if (Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return () => {};
  const N = await import('expo-notifications');
  N.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  const handled = new Set<string>();
  const respond = (response: { notification: { request: { identifier: string; content: { data?: unknown } } } }) => {
    const { identifier, content } = response.notification.request;
    const target = announcementTarget(content.data);
    if (!target || handled.has(identifier)) return;
    handled.add(identifier);
    onOpen(target);
  };
  const subscription = N.addNotificationResponseReceivedListener(respond);
  const last = N.getLastNotificationResponse();
  if (last) { respond(last); N.clearLastNotificationResponse(); }
  return () => subscription.remove();
}
