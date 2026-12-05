import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { useFacilities } from '../providers/FacilitiesProvider';
import { dataMode } from '@/services/firebase/firebase';
export function SourceNote({ language = 'en' }: { language?: 'en' | 'ar' }) {
  const { status, stamp, message, preferenceError, retry } = useFacilities();
  const labels =
    language === 'ar'
      ? {
          loading: 'جارٍ تحميل بيانات الجامعة…',
          sample: 'بيانات تجريبية',
          live: dataMode === 'emulator' ? 'بيانات تجريبية مباشرة · Firestore' : 'بيانات الجامعة المباشرة',
          cache: 'نسخة محفوظة',
          unavailable: 'بيانات الجامعة غير متاحة',
        }
      : {
          loading: 'Loading campus information…',
          sample: 'Sample campus information',
          live: dataMode === 'emulator' ? 'Live local demo · Firestore' : 'Live campus data',
          cache: 'Offline copy',
          unavailable: 'Campus data unavailable',
        };
  return (
    <View className="gap-2">
      <Text accessibilityLiveRegion="polite" className="font-body text-xs text-slate">
        {[
          labels[status],
          status === 'cache' && stamp ? new Date(stamp).toLocaleString() : null,
          message,
          preferenceError,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {(status === 'cache' || status === 'unavailable' || !!preferenceError) && (
        <AppButton
          variant="secondary"
          label={language === 'ar' ? 'إعادة تحميل البيانات' : 'Retry campus data'}
          onPress={retry}
        />
      )}
    </View>
  );
}
