import * as WebBrowser from 'expo-web-browser';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
WebBrowser.maybeCompleteAuthSession();
export default function CalendarConnect() {
  return <View className="flex-1 justify-center p-5"><Text>Return to the Schedule tab after connecting Google Calendar.</Text><Link href="/schedule">Back to schedule</Link></View>;
}
