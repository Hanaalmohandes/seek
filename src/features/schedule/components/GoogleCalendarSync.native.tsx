import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform, Text, View } from 'react-native';
import { CalendarSyncPanel } from './CalendarSyncPanel';
import { CALENDAR_SCOPE } from '../services/googleCalendar';
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
export function GoogleCalendarSync() {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient || !webClientId || (Platform.OS === 'ios' && !iosClientId))
    return <View className="gap-2 rounded-2xl border border-line p-4"><Text className="font-heavy text-base text-navy">Google Calendar</Text><Text className="font-body text-sm text-slate">Google Calendar connects in an installed Seek build after Google setup. Your lectures still save on this device.</Text></View>;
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
