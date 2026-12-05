import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { cacheNamespace } from '@/services/firebase/firebase';
import { disablePush, enablePush, pushAvailability, updatePushLanguage } from '../services/push';
const key = cacheNamespace + '.device.pushToken';
export function AlertSettings({ language }: { language: 'en' | 'ar' }) {
  const [token, setToken] = useState(''),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false);
  const unavailable = pushAvailability();
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(key)
      .then((value) => {
        if (active) {
          setToken(value || '');
          setReady(true);
        }
      })
      .catch(() => {
        if (active) setError('Could not read notification settings.');
      });
    return () => {
      active = false;
    };
  }, []);
  const languageWrites = useRef(Promise.resolve());
  useEffect(() => {
    if (!ready || !token || unavailable) return;
    let active = true;
    languageWrites.current = languageWrites.current
      .then(async () => {
        if (active) await updatePushLanguage(token, language);
      })
      .catch(() => {
        if (active)
          setError(language === 'ar' ? 'تعذّر تحديث لغة التنبيهات.' : 'Could not update the alert language.');
      });
    return () => {
      active = false;
    };
  }, [token, ready, language, unavailable]);
  async function toggle() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      if (token) {
        await disablePush(token);
        await AsyncStorage.removeItem(key);
        setToken('');
      } else {
        const next = await enablePush(language);
        try {
          await AsyncStorage.setItem(key, next);
        } catch (e) {
          await disablePush(next);
          throw e;
        }
        setToken(next);
      }
    } catch (e) {
      setError(
        e instanceof Error && e.message.includes('Notifications are disabled')
          ? e.message
          : 'Could not update alerts. Check permissions and connectivity, then retry.'
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <View className="gap-2">
      {unavailable ? (
        <Text className="font-body text-sm text-slate">
          {language === 'ar'
            ? {
                'Open the phone app to enable push notifications.':
                  'افتح تطبيق الهاتف لتفعيل تنبيهات الإعلانات.',
                'Connect Firebase before enabling announcement notifications.':
                  'اتصل بقاعدة بيانات الجامعة لتفعيل التنبيهات.',
                'Real push notifications need a development build. See START_HERE.md.':
                  'تحتاج التنبيهات إلى نسخة تطوير مثبتة على الهاتف.',
                'Add your Expo project ID before enabling notifications.':
                  'أضف معرّف مشروع Expo لتفعيل التنبيهات.',
              }[unavailable] || unavailable
            : unavailable}
        </Text>
      ) : (
        <AppButton
          label={
            language === 'ar'
              ? busy
                ? 'جارٍ الحفظ…'
                : token
                  ? 'إيقاف التنبيهات'
                  : 'تفعيل التنبيهات'
              : busy
                ? 'Saving…'
                : token
                  ? 'Turn off announcement alerts'
                  : 'Enable announcement alerts'
          }
          variant="secondary"
          disabled={busy || !ready}
          onPress={() => void toggle()}
        />
      )}
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
}
