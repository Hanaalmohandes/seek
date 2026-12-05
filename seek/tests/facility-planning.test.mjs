import assert from 'node:assert/strict';
import test from 'node:test';
import {
  availability,
  alternatives,
  matchesStudy,
  nextClass,
  visitEstimate,
} from '../src/features/facilities/availability.ts';
import { facilities } from '../src/features/facilities/data/samples.ts';
import { decodeFacility, decodeNotice } from '../src/features/facilities/logic.ts';
const f = (id) => facilities.find((row) => row.id === id);
const copy = f('copy-center'),
  sunday = (time) => new Date('2026-11-29T' + time + ':00Z');
const notice = {
  id: 'work',
  facilityId: 'copy-center',
  type: 'Closure',
  closureStart: sunday('08:40').toISOString(),
  closureEnd: sunday('08:50').toISOString(),
};
test('Cairo opening and closing boundaries use the weekly timetable and preserve unknown hours', () => {
  assert.equal(availability(copy, [], sunday('06:59')).state, 'closed');
  assert.equal(availability(copy, [], sunday('07:00')).state, 'open');
  assert.equal(availability(copy, [], sunday('14:00')).label, 'Closing in 30 min');
  assert.equal(availability(copy, [], sunday('14:30')).state, 'closed');
  assert.equal(availability(copy, [], new Date('2026-12-04T09:00Z')).label, 'Closed today');
  assert.equal(availability(f('eng-labs'), [], sunday('09:00')).state, 'unknown');
  assert.equal(
    availability({ ...copy, hours: 'Thu · 10 PM–2 AM' }, [], new Date('2026-12-03T23:00Z')).state,
    'open'
  );
  assert.equal(availability(f('slc-lounge'), [], sunday('22:00')).label, 'Open 24 hours');
  assert.equal(availability(copy, [], new Date('2026-07-05T06:00:00Z')).state, 'open');
});
test('whole-facility closures override hours only during the published window and surface matching open services', () => {
  assert.equal(availability(copy, [notice], sunday('08:35')).remaining, 5);
  assert.equal(availability(copy, [notice], sunday('08:40')).label, 'Temporarily closed');
  assert.equal(availability(copy, [notice], sunday('08:50')).state, 'open');
  assert.equal(availability(copy, [{ ...notice, closureEnd: undefined }], sunday('08:45')).state, 'open');
  const rows = alternatives(copy, facilities, [notice], sunday('08:45'));
  assert.deepEqual(
    rows.map((row) => [row.facility.id, row.shared]),
    [['slc-lounge', ['Printing']]]
  );
  assert.deepEqual(alternatives(f('pharmacy-clinic'), facilities, [], sunday('20:00')), []);
  const stored = decodeNotice('test', {
    ...notice,
    date: sunday('08:00').toISOString(),
    en: { title: 'Closed', body: 'Testing' },
    closureStart: { toDate: () => sunday('08:40') },
  });
  assert.equal(decodeNotice('test', stored).closureStart, notice.closureStart);
});
test('study spaces must match every selected amenity and older documents remain usable', () => {
  assert.deepEqual(
    facilities.filter((r) => matchesStudy(r, ['Wi-Fi', 'Quiet'])).map((r) => r.id),
    ['library']
  );
  assert.deepEqual(
    facilities.filter((r) => matchesStudy(r, ['Group tables'])).map((r) => r.id),
    ['slc-lounge']
  );
  assert.equal(matchesStudy({ ...copy, amenities: ['Wi-Fi'] }, ['Wi-Fi']), false);
  assert.equal(matchesStudy(decodeFacility('old', { ...copy, amenities: undefined }), []), false);
});
test('planner accounts for both walking legs, time spent, current lectures and closure during a stop', () => {
  const now = sunday('08:35'),
    lecture = { day: 'sun', start: '11:00', end: '12:00', courseName: 'Lab' };
  assert.equal(nextClass([lecture], now).until, 25);
  assert.equal(nextClass([lecture], sunday('09:00')).ongoing, lecture);
  assert.equal(nextClass([lecture], sunday('10:00')).next, undefined);
  assert.equal(visitEstimate(copy, [], now, 25, 5, 5, 3), 'You have 12 min to spare.');
  assert.equal(visitEstimate(copy, [], now, 25, 5, 25, 3), 'You would be 8 min late.');
  assert.equal(visitEstimate(copy, [], now, 25, 5, 17, 3), 'You would arrive just as class starts.');
  assert.match(visitEstimate(copy, [notice], now, 25, 1, 5, 3), /closes before/);
  assert.match(visitEstimate(copy, [notice], now, 25, 5, 5, 3), /closed when/);
});
