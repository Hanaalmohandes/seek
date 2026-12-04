import * as Google from 'expo-auth-session/providers/google';
import { makeRedirectUri, ResponseType } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from 'react-native';
import { CalendarSyncPanel } from './CalendarSyncPanel';
import { CALENDAR_SCOPE } from '../services/googleCalendar';
WebBrowser.maybeCompleteAuthSession();
const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
export function GoogleCalendarSync() {
  return clientId ? <Configured /> : <View className="gap-2 rounded-2xl border border-line p-4"><Text className="font-heavy text-base text-navy">Google Calendar</Text><Text className="font-body text-sm text-slate">Google Calendar has not been configured for this app yet. Your lectures still save on this device.</Text></View>;
}
function Configured() {
  const [request, , prompt] = Google.useAuthRequest({ webClientId: clientId, scopes: [CALENDAR_SCOPE], responseType: ResponseType.Token, redirectUri: makeRedirectUri({ path: 'calendar-connect' }) });
  async function authorize() {
    if (!request) throw new Error('Google sign-in is loading. Try again.');
    const result = await prompt();
    if (result.type !== 'success') throw new Error('Google Calendar connection was cancelled or failed.');
    const token = result.authentication?.accessToken ?? result.params.access_token;
    if (!token) throw new Error('Google did not return Calendar access. Please try again.');
    return token;
  }
  return <CalendarSyncPanel authorize={authorize} />;
}
