import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';

import { disableAnnouncementAlerts, enableAnnouncementAlerts, pushUnavailable, savedPushToken } from '../services/push';

export function AnnouncementAlerts() {
  const unavailable = pushUnavailable();
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'saving'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    savedPushToken()
      .then(value => { if (active) setToken(value); })
      .catch(() => { if (active) setError('Your alert setting could not be read. You can turn alerts on again.'); })
      .finally(() => { if (active) setState('ready'); });
    return () => { active = false; };
  }, []);

  async function toggle() {
    setState('saving'); setError('');
    try {
      if (token) { await disableAnnouncementAlerts(token); setToken(null); }
      else setToken(await enableAnnouncementAlerts());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your alert setting could not be saved. Please try again.');
    } finally { setState('ready'); }
  }

  return <Card className="mb-4 gap-2">
    <Text className="font-heavy text-base text-navy">Announcement alerts</Text>
    {unavailable ? <Text className="font-body text-sm text-slate">{unavailable}</Text> : <>
      <Text accessibilityLiveRegion="polite" className="font-body text-sm text-slate">
        {state === 'loading' ? 'Checking your alert setting…' : token ? 'On. This phone gets a notification when a new facility announcement is posted.' : 'Off. Turn on to get a notification when a new facility announcement is posted.'}
      </Text>
      <AppButton disabled={state !== 'ready'} variant={token ? 'secondary' : 'primary'} icon={token ? 'notifications-off-outline' : 'notifications-outline'}
        label={state === 'saving' ? 'Saving…' : token ? 'Turn off alerts' : 'Turn on alerts'} onPress={() => void toggle()} />
    </>}
    {!!error && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{error}</Text>}
  </Card>;
}
