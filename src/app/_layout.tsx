import '../../global.css';

import {
  Overpass_400Regular,
  Overpass_600SemiBold,
  Overpass_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/overpass';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/features/auth';
import { CatalogProvider, useAnnouncementTaps } from '@/features/facilities';
import { LocationsProvider } from '@/features/campus';
import { PersonalHubProvider } from '@/features/personal-hub';
import { ScheduleProvider } from '@/features/schedule';
import { colors } from '@/theme/tokens';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Overpass_400Regular,
    Overpass_600SemiBold,
    Overpass_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <AuthProvider>
      <CatalogProvider>
        <LocationsProvider>
          <PersonalHubProvider>
            <ScheduleProvider>
              <StatusBar style="dark" />
              <AppStack />
            </ScheduleProvider>
          </PersonalHubProvider>
        </LocationsProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}

function AppStack() {
  const { status } = useAuth();
  const ready = status !== 'loading';
  useAnnouncementTaps(ready && status !== 'signedOut');

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.paper } }}>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={status !== 'signedOut'}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ headerShown: false }} />
        <Stack.Screen name="building/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="directions/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="facility/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="announcements" options={{ headerShown: false }} />
        <Stack.Screen name="saved-routes" options={{ headerShown: false }} />
        <Stack.Screen name="calendar-connect" options={{ headerShown: false }} />
        <Stack.Screen name="favorites" options={{ headerShown: false }} />
        <Stack.Screen name="lecture/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="lecture/edit" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
