import assert from 'node:assert/strict';
import test from 'node:test';

import { authErrorMessage, validateSignIn, validateSignUp } from '../src/features/auth/utils/validation.ts';

const good = { name: 'Hana Almohandes', studentId: '239489', faculty: 'Informatics and Computer Science', email: 'hana@example.com', password: 'campus2026', confirm: 'campus2026' };

test('sign-up accepts valid student details and matches the Firestore rules', () => {
  assert.deepEqual(validateSignUp(good), {});
  assert.ok(validateSignUp({ ...good, studentId: '12345' }).studentId);
  assert.ok(validateSignUp({ ...good, studentId: '1234567890123' }).studentId);
  assert.ok(validateSignUp({ ...good, studentId: '23948a' }).studentId);
  assert.ok(validateSignUp({ ...good, name: ' ' }).name);
  assert.ok(validateSignUp({ ...good, faculty: 'x'.repeat(121) }).faculty);
  assert.ok(validateSignUp({ ...good, email: 'hana@' }).email);
});

test('sign-up rejects weak or mismatched passwords', () => {
  assert.ok(validateSignUp({ ...good, password: 'short1', confirm: 'short1' }).password);
  assert.ok(validateSignUp({ ...good, password: 'onlyletters', confirm: 'onlyletters' }).password);
  assert.ok(validateSignUp({ ...good, password: '1234567890', confirm: '1234567890' }).password);
  assert.equal(validateSignUp({ ...good, confirm: 'campus2027' }).confirm, 'Passwords do not match.');
});

test('log-in needs an email and a password', () => {
  assert.deepEqual(validateSignIn({ email: ' hana@example.com ', password: 'x' }), {});
  assert.deepEqual(Object.keys(validateSignIn({ email: '', password: '' })).sort(), ['email', 'password']);
});

test('Firebase errors become plain messages without revealing which field was wrong', () => {
  assert.equal(authErrorMessage({ code: 'auth/user-not-found' }), authErrorMessage({ code: 'auth/wrong-password' }));
  assert.match(authErrorMessage({ code: 'auth/email-already-in-use' }), /already/);
  assert.match(authErrorMessage({ code: 'auth/network-request-failed' }), /connection/);
  assert.match(authErrorMessage(new Error('boom')), /try again/);
});
