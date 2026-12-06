import type { ExpoConfig } from 'expo/config';

const variant = process.env.APP_VARIANT ?? 'development';
const production = variant === 'production';
const staging = variant === 'staging';

const bundleId = production ? 'com.seekteam.seek' : `com.seekteam.seek.${variant}`;

export default <ExpoConfig>{
  name: production ? 'Seek' : staging ? 'Seek (Staging)' : 'Seek (Dev)',
  slug: 'seek',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'seek',
  userInterfaceStyle: 'automatic',
  ios: { supportsTablet: true, bundleIdentifier: bundleId },
  android: {
    package: bundleId,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/images/favicon.png' },
  extra: { eas: { projectId: process.env.EAS_PROJECT_ID || undefined }, androidMapsConfigured: Boolean(process.env.GOOGLE_MAPS_ANDROID_KEY), iosMapsConfigured: Boolean(process.env.GOOGLE_MAPS_IOS_KEY) },
  plugins: [
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY, iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY }],
    ['expo-location', { locationWhenInUsePermission: 'Allow Seek to find your starting point for walking directions.' }],
    ['expo-camera', { cameraPermission: 'Allow Seek to scan a campus starting point.', microphonePermission: false, recordAudioAndroid: false }],
    'expo-router',
    'expo-notifications',
    ...(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ? [['@react-native-google-signin/google-signin', { iosUrlScheme: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.split('.').reverse().join('.') }]] : []),
    ['expo-image-picker', {
      photosPermission: 'Allow Seek to choose your profile photo.',
      cameraPermission: 'Allow Seek to scan a campus sign or take your profile photo.',
      microphonePermission: false,
    }],
    [
      'expo-splash-screen',
      { image: './assets/images/splash-icon.png', resizeMode: 'contain', backgroundColor: '#ffffff' },
    ],
  ],
  experiments: { typedRoutes: true },
};
