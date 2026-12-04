import { router } from 'expo-router';
import { useEffect } from 'react';

import { listenForAnnouncementTaps } from '../services/push';

export function useAnnouncementTaps(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    let stop = () => {};
    let active = true;
    listenForAnnouncementTaps(target => {
      router.push({ pathname: '/announcements', params: target.facilityId ? { facilityId: target.facilityId } : {} });
    }).then(remove => { if (active) stop = remove; else remove(); }).catch(() => {});
    return () => { active = false; stop(); };
  }, [ready]);
}
