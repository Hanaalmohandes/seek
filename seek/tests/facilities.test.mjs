import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeFacility,
  decodeNotice,
  searchFacilities,
  newestFirst,
  validateReport,
} from '../src/features/facilities/logic.ts';
import { facilities, announcements } from '../src/features/facilities/data/samples.ts';

test('directory combines category, building, and service words without case or spacing sensitivity', () => {
  assert.deepEqual(
    searchFacilities(facilities, 'Services', '  BINDING  9 ').map((f) => f.id),
    ['copy-center']
  );
  assert.deepEqual(searchFacilities(facilities, 'Library', 'binding'), []);
  assert.equal(searchFacilities(facilities, 'All', '').length, facilities.length);
  assert.throws(() => decodeFacility('bad', { ...facilities[0], services: 'Seating' }));
});
test('notice conversion accepts Firestore time and cached ISO dates, falls back to English, and sorts newest first', () => {
  const ts = { toDate: () => new Date('2026-11-29T10:05:00Z') };
  const n = decodeNotice('new', { ...announcements[0], date: ts, ar: null });
  assert.equal(n.ar.title, n.en.title);
  assert.equal(decodeNotice(n.id, n).date, n.date);
  assert.equal(newestFirst([decodeNotice('older', announcements[1]), n])[0].id, 'new');
  assert.throws(() => decodeNotice('bad', { ...n, date: 'yesterday' }));
});
test('issue form validates facility, allowed category and trimmed message at both character limits', () => {
  const check = (message, changes = {}) =>
    validateReport({ facilityId: 'library', category: 'Maintenance', message, ...changes });
  assert.ok(check('         a   '));
  assert.equal(check('1234567890'), null);
  assert.equal(check('a'.repeat(500)), null);
  assert.ok(check('a'.repeat(501)));
  assert.ok(check('Enough words here', { category: 'x' }));
  assert.ok(check('Enough words here', { facilityId: '' }));
});
