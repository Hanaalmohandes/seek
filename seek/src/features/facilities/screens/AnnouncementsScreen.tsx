import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { useFacilities } from '../providers/FacilitiesProvider';
import { AlertSettings } from '../components/AlertSettings';
import { SourceNote } from '../components/SourceNote';
import { Alternatives } from '../components/Alternatives';
import { useCampusNow } from '../components/useCampusNow';
const labels = { All: 'الكل', Closure: 'إغلاق', Maintenance: 'صيانة', Hours: 'المواعيد' };
type Filter = keyof typeof labels;
export default function AnnouncementsScreen() {
  const { facilityId, noticeId } = useLocalSearchParams<{ facilityId?: string; noticeId?: string }>();
  const now = useCampusNow();
  const insets = useSafeAreaInsets();
  const {
    data: { announcements, facilities },
    prefs,
    save,
    ready,
    status,
  } = useFacilities();
  const [type, setType] = useState<Filter>('All'),
    [onlyFacility, setOnlyFacility] = useState(!!facilityId);
  const [unread, setUnread] = useState(false),
    [opened, setOpened] = useState<string | undefined>(noticeId);
  useEffect(() => {
    setOnlyFacility(!!facilityId);
    setOpened(noticeId);
    setType('All');
    setUnread(false);
  }, [facilityId, noticeId]);
  useEffect(() => {
    if (ready && noticeId && announcements.some((n) => n.id === noticeId) && !prefs.read.includes(noticeId)) {
      void save((p) => (p.read.includes(noticeId) ? p : { ...p, read: [...p.read, noticeId] }));
    }
  }, [ready, noticeId, announcements, prefs.read]);
  const ar = prefs.language === 'ar',
    direction = ar ? 'rtl' : 'ltr';
  const notices = announcements.filter(
    (n) =>
      (!onlyFacility || n.facilityId === facilityId) &&
      (type === 'All' || n.type === type) &&
      (!unread || !prefs.read.includes(n.id))
  );
  const openNotice = (id: string) => {
    setOpened(opened === id ? undefined : id);
    void save((p) => (p.read.includes(id) ? p : { ...p, read: [...p.read, id] }));
  };
  // Put a tapped push notification first, even when newer announcements also exist.
  const items = noticeId
    ? [...notices.filter((n) => n.id === noticeId), ...notices.filter((n) => n.id !== noticeId)]
    : notices;
  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingHorizontal: 20,
        paddingBottom: 40,
        direction,
      }}
    >
      <AppButton
        label={ar ? 'العودة إلى المرافق' : 'Back to facilities'}
        variant="ghost"
        icon={ar ? 'arrow-forward' : 'arrow-back'}
        onPress={() => router.replace('/facilities')}
      />
      <Text className="mt-4 font-heavy text-3xl text-navy">{ar ? 'الإعلانات' : 'Announcements'}</Text>
      <View className="my-3">
        <SourceNote language={prefs.language} />
      </View>
      <View className="mb-4 flex-row gap-2">
        {(['en', 'ar'] as const).map((lang) => (
          <Chip
            key={lang}
            label={lang === 'en' ? 'English' : 'العربية'}
            selected={prefs.language === lang}
            onPress={() => void save((p) => ({ ...p, language: lang }))}
          />
        ))}
      </View>
      <ScrollView horizontal className="mb-4" contentContainerStyle={{ gap: 8 }}>
        {(Object.keys(labels) as Filter[]).map((t) => (
          <Chip key={t} label={ar ? labels[t] : t} selected={t === type} onPress={() => setType(t)} />
        ))}
        <Chip label={ar ? 'غير مقروء' : 'Unread'} selected={unread} onPress={() => setUnread(!unread)} />
      </ScrollView>
      {onlyFacility && (
        <AppButton
          label={ar ? 'عرض كل المرافق' : 'Show all facilities'}
          variant="secondary"
          onPress={() => setOnlyFacility(false)}
        />
      )}
      <View className="mb-5">
        <AlertSettings language={prefs.language} />
      </View>
      <View className="gap-4">
        {items.map((n) => {
          const facility = facilities.find((f) => f.id === n.facilityId);
          const openedNow = opened === n.id,
            read = prefs.read.includes(n.id);
          return (
            <Card key={n.id} className="gap-3">
              <Text className="font-semibold text-xs text-slate">
                {ar ? labels[n.type] : n.type.toUpperCase()} · {n.date.slice(0, 10)} ·{' '}
                {read ? (ar ? 'مقروء' : 'Read') : ar ? 'غير مقروء' : 'Unread'}
              </Text>
              <Text className="font-heavy text-xl text-navy" style={{ textAlign: ar ? 'right' : 'left' }}>
                {n[prefs.language].title}
              </Text>
              <Text
                className="font-body text-base text-slate"
                style={{ textAlign: ar ? 'right' : 'left', writingDirection: direction }}
                numberOfLines={openedNow ? undefined : 2}
              >
                {n[prefs.language].body}
              </Text>
              <AppButton
                disabled={!ready}
                variant="ghost"
                label={
                  openedNow
                    ? ar
                      ? 'إغلاق التفاصيل'
                      : 'Close notice details'
                    : ar
                      ? 'قراءة الإعلان'
                      : 'Read notice'
                }
                onPress={() => openNotice(n.id)}
              />
              {facility &&
                n.type === 'Closure' &&
                n.closureStart &&
                n.closureEnd &&
                Date.parse(n.closureStart) <= +now &&
                +now < Date.parse(n.closureEnd) && (
                  <Alternatives
                    facility={facility}
                    facilities={facilities}
                    notices={announcements}
                    now={now}
                    arabic={ar}
                  />
                )}
              {facility && (
                <AppButton
                  label={facility.name}
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/facility/[id]', params: { id: facility.id } })}
                />
              )}
            </Card>
          );
        })}
      </View>
      {!items.length && status !== 'loading' && status !== 'unavailable' && (
        <Card className="gap-2">
          <Text className="font-heavy text-lg text-navy">{ar ? 'لا توجد إعلانات' : 'No announcements'}</Text>
          <AppButton
            label={ar ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
            onPress={() => {
              setType('All');
              setUnread(false);
              setOnlyFacility(false);
            }}
          />
        </Card>
      )}
    </ScrollView>
  );
}
