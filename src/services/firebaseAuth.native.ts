import AsyncStorage from '@react-native-async-storage/async-storage';
import * as firebaseAuth from '@firebase/auth';
import type { FirebaseApp } from 'firebase/app';
import { initializeAuth, type Auth, type Persistence } from 'firebase/auth';

const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

export function createAuth(app: FirebaseApp): Auth {
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
