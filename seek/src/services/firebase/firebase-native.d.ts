import 'firebase/auth';
// Firebase exposes this function at runtime in its React Native entry point,
// but the firebase/auth type barrel currently omits it.
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): import('firebase/auth').Persistence;
}
