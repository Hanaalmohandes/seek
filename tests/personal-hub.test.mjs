import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProfile } from '../src/features/personal-hub/services/validation.ts';

const valid = { name: 'Youssef Mohamed', studentId: '239461', faculty: 'Computer Science', email: 'student@example.edu' };
test('accepts valid profile fields', () => assert.equal(validateProfile(valid), null));
test('rejects nonnumeric student ID', () => assert.match(validateProfile({ ...valid, studentId: 'abc123' }), /Student ID/));
test('rejects malformed email', () => assert.match(validateProfile({ ...valid, email: 'invalid-email' }), /email/));
test('rejects a one-letter name and faculty, and trims spaces first', () => {
  assert.match(validateProfile({ ...valid, name: ' Y ' }), /full name/);
  assert.match(validateProfile({ ...valid, faculty: ' ' }), /faculty/);
  assert.equal(validateProfile({ ...valid, studentId: ' 239461 ' }), null);
});
test('without an account, a blank email and faculty are allowed but a wrong email is not', () => {
  assert.equal(validateProfile({ ...valid, email: '', faculty: '' }, false), null);
  assert.match(validateProfile({ ...valid, email: 'nope' }, false), /email/);
  assert.match(validateProfile({ ...valid, email: '' }, true), /email/);
});
