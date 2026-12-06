import test from 'node:test';
import assert from 'node:assert/strict';
import { searchFacilities, validateReport } from '../src/features/facilities/logic.ts';
import { facilities, announcements } from '../src/features/facilities/data/samples.ts';
import { isFacility, isNotice } from '../src/features/facilities/services/catalogValidation.ts';

test('directory combines category, building, and service words without case or spacing sensitivity', () => {
  assert.deepEqual(searchFacilities(facilities, 'Services', '  BINDING  9 ').map((f) => f.id), ['copy-center']);
  assert.deepEqual(searchFacilities(facilities, 'Library', 'binding'), []);
  assert.equal(searchFacilities(facilities, 'All', '').length, facilities.length);
});
test('stored facilities and notices accept amenities and closure windows and reject bad values', () => {
  assert.ok(facilities.every(isFacility));
  assert.ok(announcements.every(isNotice));
  assert.equal(isFacility({ ...facilities[0], amenities: ['Sauna'] }), false);
  assert.equal(isFacility({ ...facilities[0], services: 'Seating' }), false);
  assert.ok(isNotice({ ...announcements[0], closureStart: '2026-11-29T08:40:00.000Z', closureEnd: '2026-11-29T08:50:00.000Z' }));
  assert.equal(isNotice({ ...announcements[0], closureStart: '2026-11-29T08:40:00.000Z' }), false);
});
test('issue form validates facility, allowed category and trimmed message at both character limits', () => {
  const check = (message, changes = {}) => validateReport({ facilityId: 'library', category: 'Maintenance', message, ...changes });
  assert.ok(check('         a   '));
  assert.equal(check('1234567890'), null);
  assert.equal(check('a'.repeat(500)), null);
  assert.ok(check('a'.repeat(501)));
  assert.ok(check('Enough words here', { category: 'x' }));
  assert.ok(check('Enough words here', { facilityId: '' }));
});
