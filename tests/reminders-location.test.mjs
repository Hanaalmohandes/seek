import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_REMINDER_LABEL, DEFAULT_REMINDER_MINUTES, LECTURE_REMINDER_OPTIONS, PROFILE_REMINDER_MINUTES,
  defaultLectureReminder, reminderMinutesFromLabel,
} from '../src/features/schedule/data/reminders.ts';
import { checkPosition, insideCampus } from '../src/features/campus/utils/positionCheck.ts';
import { CAMPUS_BOUNDARY } from '../src/features/campus/data/campusBoundary.ts';

test('profile default reminder and new lecture default agree at 30 minutes', () => {
  assert.equal(DEFAULT_REMINDER_MINUTES, 30);
  assert.equal(DEFAULT_REMINDER_LABEL, '30 minutes before');
  assert.equal(defaultLectureReminder({ remindersEnabled: true, reminderTime: DEFAULT_REMINDER_LABEL }), 30);
  assert.equal(defaultLectureReminder({ remindersEnabled: true, reminderTime: '1 hour before' }), 60);
  assert.equal(defaultLectureReminder({ remindersEnabled: false, reminderTime: '10 minutes before' }), null);
  assert.equal(defaultLectureReminder({ remindersEnabled: true, reminderTime: 'garbage' }), 30);
  assert.equal(reminderMinutesFromLabel('45 minutes before'), null);
  for (const minutes of PROFILE_REMINDER_MINUTES)
    assert.ok(LECTURE_REMINDER_OPTIONS.includes(minutes), `lecture form offers ${minutes} min`);
});

test('location readings are checked against the OSM campus wall', () => {
  const now = 1_800_000_000_000;
  const middle = { latitude: 30.1189, longitude: 31.6110, accuracy: 12, timestamp: now - 5000 };
  const inside = checkPosition(middle, now, CAMPUS_BOUNDARY);
  assert.ok(inside.ok && inside.onCampus && inside.distanceFromCampus === 0);
  assert.deepEqual(inside.ok && inside.warnings, []);
  assert.ok(insideCampus(middle, CAMPUS_BOUNDARY));
  assert.equal(checkPosition({ ...middle, timestamp: now - 10 * 60 * 1000 }, now, CAMPUS_BOUNDARY).ok, false);
  assert.equal(checkPosition({ ...middle, latitude: Number.NaN }, now, CAMPUS_BOUNDARY).ok, false);
  const vague = checkPosition({ ...middle, accuracy: 450 }, now, CAMPUS_BOUNDARY);
  assert.ok(vague.ok && vague.warnings.some(w => w.includes('450 m')));
  assert.ok(vague.ok && vague.warnings.some(w => w.includes('campus wall')));
  const unknown = checkPosition({ ...middle, accuracy: null }, now, CAMPUS_BOUNDARY);
  assert.ok(unknown.ok && unknown.warnings.length === 1);
  const cairo = checkPosition({ latitude: 30.0444, longitude: 31.2357, accuracy: 10, timestamp: now }, now, CAMPUS_BOUNDARY);
  assert.ok(cairo.ok && !cairo.onCampus && cairo.distanceFromCampus > 30000);
  const [lat, lon] = CAMPUS_BOUNDARY[0];
  const nearWall = checkPosition({ latitude: lat + 0.002, longitude: lon, accuracy: 10, timestamp: now }, now, CAMPUS_BOUNDARY);
  assert.ok(nearWall.ok);
});
