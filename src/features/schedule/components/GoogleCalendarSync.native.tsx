import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { CalendarSyncPanel } from './CalendarSyncPanel';
import { DeviceCalendarSync } from './DeviceCalendarSync';
import { CALENDAR_SCOPE } from '../services/googleCalendar';
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
export function GoogleCalendarSync() {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient || !webClientId || (Platform.OS === 'ios' && !iosClientId))
    return <DeviceCalendarSync />;
  async function authorize() {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId, iosClientId, scopes: [CALENDAR_SCOPE] });
    await GoogleSignin.hasPlayServices();
    const result = await GoogleSignin.signIn();
    if (result.type !== 'success') throw new Error('Google connection was cancelled.');
    const scopes = await GoogleSignin.addScopes({ scopes: [CALENDAR_SCOPE] });
    if (scopes?.type !== 'success') throw new Error('Google Calendar access was not granted.');
    return (await GoogleSignin.getTokens()).accessToken;
  }
  return <CalendarSyncPanel authorize={authorize} />;
}
