import assert from 'node:assert/strict';
import test from 'node:test';

import { announcementTarget, isExpoPushToken, pushUnavailableReason } from '../src/features/facilities/services/pushPayload.ts';

test('only well-formed Expo push tokens are accepted', () => {
  assert.ok(isExpoPushToken('ExpoPushToken[abc-123_X]'));
  assert.ok(isExpoPushToken('ExponentPushToken[abc]'));
  for (const bad of [null, '', 'ExpoPushToken[]', 'ExpoPushToken[a b]', 'fcm-token', 'ExpoPushToken[' + 'a'.repeat(300) + ']'])
    assert.equal(isExpoPushToken(bad), false, String(bad));
});

test('a tapped notification opens announcements only when it names one', () => {
  assert.deepEqual(announcementTarget({ announcementId: 'n1', facilityId: 'library' }), { announcementId: 'n1', facilityId: 'library' });
  assert.deepEqual(announcementTarget({ announcementId: 'n1', facilityId: '' }), { announcementId: 'n1' });
  assert.equal(announcementTarget({ facilityId: 'library' }), null);
  assert.equal(announcementTarget(null), null);
  assert.equal(announcementTarget('n1'), null);
});

test('alerts explain why they are unavailable in the browser, Expo Go or without setup', () => {
  const ready = { web: false, expoGo: false, firebase: true, projectId: 'abc' };
  assert.equal(pushUnavailableReason(ready), null);
  assert.match(pushUnavailableReason({ ...ready, web: true }), /phone app/);
  assert.match(pushUnavailableReason({ ...ready, expoGo: true }), /development build/);
  assert.match(pushUnavailableReason({ ...ready, firebase: false }), /Firebase/);
  assert.match(pushUnavailableReason({ ...ready, projectId: undefined }), /EAS_PROJECT_ID/);
});
