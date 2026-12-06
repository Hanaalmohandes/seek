import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { initializeApp, deleteApp } from 'firebase/app';
import { initializeApp as adminApp, deleteApp as deleteAdmin } from 'firebase-admin/app';
import { getAuth as adminAuth } from 'firebase-admin/auth';
import { createUserWithEmailAndPassword, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, getDocs, getDocsFromServer, setDoc, collection, Timestamp, terminate, serverTimestamp } from 'firebase/firestore';
import { getBytes, ref } from 'firebase/storage';
import { addDoc, getDocs as listDocs } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { createSeekClient } from '../client/seek.mjs';

import { startLocalCallable } from '../scripts/local-callable.mjs';

const projectId = 'demo-seek';
const config = { projectId, apiKey: 'local-demo-only', storageBucket: 'demo-seek.appspot.com', appId: '1:123:web:demo' };
const clients = [];
const makeClient = name => {
  const app = initializeApp(config, name);
  const client = createSeekClient(app, { emulatorHost: '127.0.0.1' });
  clients.push({ app, client });
  return client;
};
const once = subscribe => new Promise((resolve, reject) => {
  const stop = subscribe(result => { stop(); resolve(result); }, error => { stop(); reject(error); });
});
const seed = () => execFileSync(process.execPath, ['scripts/seed.mjs'], {encoding:'utf8'});
let a, b, guest, admin, uid, server;
const lecture = {id:'lecture-1',courseCode:'CS 301',courseName:'Mobile App Development',
  type:'lecture',locationId:'ics',room:'H-201',day:'sun',start:'09:00',end:'10:00',lecturer:'',reminderMinutes:15};

before(async () => {
  assert.equal(process.env.GCLOUD_PROJECT, projectId, 'Use npm test against the demo emulators.');
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST);
  server = await startLocalCallable();
  admin = adminApp({ projectId }, 'test-claims');
  a = makeClient('A'); b = makeClient('B'); guest = makeClient('guest');
  for (const [i, client] of [a,b].entries()) {
    await createUserWithEmailAndPassword(client.auth, 'test'+i+'@example.test', 'demo-fixture-2026');
  }
  uid = a.auth.currentUser.uid;
});
after(async () => {
  for (const {app,client} of clients) { await terminate(client.db); await deleteApp(app); }
  if (server) await new Promise(resolve => server.close(resolve));
  if (admin) await deleteAdmin(admin);
});

test('seed is repeatable and the app reads joined bilingual campus data', async () => {
  assert.match(seed(), /added: 9/);
  assert.match(seed(), /added: 0/);
  const facilities = await once((ok,fail) => a.watchFacilities(ok,fail));
  assert.equal(facilities.length,6);
  assert.ok(facilities.some(f => f.locationId === 'library'));
  const notices = await once((ok,fail) => a.watchNotices('library',ok,fail));
  assert.equal(notices.length,1);
  assert.ok(notices[0].ar.title && notices[0].en.title);
  assert.equal(notices[0].date,'2026-10-24');
});

test('authentication and maintainer roles protect catalog access', async () => {
  const row = doc(a.db, 'facilities/library');
  await assert.rejects(getDoc(doc(guest.db,row.path)), {code:'permission-denied'});
  await assert.rejects(setDoc(row,{name:'Updated library'},{merge:true}), {code:'permission-denied'});
  await adminAuth(admin).setCustomUserClaims(b.auth.currentUser.uid, {maintainer:true});
  await b.auth.currentUser.getIdToken(true);
  const notice={facilityId:'library',type:'Hours',en:{title:'Test',body:'Test hours'},ar:{title:'تجربة',body:'ساعات العمل'},date:Timestamp.now(),notify:false};
  await setDoc(doc(b.db,'announcements/verified'),notice);
  await assert.rejects(setDoc(doc(b.db,'announcements/invalid'),{...notice,facilityId:'missing'}), {code:'permission-denied'});
});

test('profile is private, uses the Auth email and permits only approved fields', async () => {
  const profile={name:'Demo Student',faculty:'ICS',studentId:'123456',email:a.auth.currentUser.email};
  await a.saveProfile(profile);
  assert.equal((await a.loadProfile()).studentId,'123456');
  await assert.rejects(getDoc(doc(b.db,'users',uid)), {code:'permission-denied'});
  await assert.rejects(a.saveProfile({maintainer:true}), {code:'permission-denied'});
});

test('favourites follow the account and only the owner can read or change them', async () => {
  const mine = doc(a.db,'users',uid,'hub','favorites');
  await setDoc(mine, {ids:['library','food-court']});
  assert.deepEqual((await getDoc(mine)).data().ids, ['library','food-court']);
  await assert.rejects(getDoc(doc(b.db,'users',uid,'hub','favorites')), {code:'permission-denied'});
  await assert.rejects(setDoc(doc(b.db,'users',uid,'hub','favorites'), {ids:[]}), {code:'permission-denied'});
  await assert.rejects(setDoc(mine, {ids:['library'], extra:true}), {code:'permission-denied'});
  await assert.rejects(setDoc(mine, {ids:'library'}), {code:'permission-denied'});
});

test('profile-photo upload enforces ownership and accepted image type', async () => {
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a7kAAAAASUVORK5CYII=', 'base64');
  const path=await a.uploadAvatar(bytes, 'image/png');
  assert.equal(path, 'profilePhotos/'+uid+'/avatar');
  assert.equal((await getBytes(ref(a.storage,path))).byteLength,bytes.length);
  await assert.rejects(getBytes(ref(b.storage,path)),{code:'storage/unauthorized'});
  await assert.rejects(a.uploadAvatar(bytes,'text/plain'),{code:'storage/unauthorized'});
});

test('callable supports create, edit, adjacent classes and repeated delete', async () => {
  await a.saveLecture(lecture);
  await a.saveLecture({...lecture,courseName:'Mobile Development'});
  await a.saveLecture({...lecture,id:'next',start:'10:00',end:'11:00'});
  const saved=await once((ok,fail) => a.watchLectures(ok,fail));
  assert.equal(saved.length,2);
  assert.equal(saved.find(l=>l.id===lecture.id).courseName,'Mobile Development');
  await a.deleteLecture('next'); await a.deleteLecture('next');
  await assert.rejects(a.saveLecture({...lecture,id:'bad',start:'11:00'}),{code:'functions/invalid-argument'});
  await assert.rejects(a.saveLecture({...lecture,id:'bad',locationId:'missing'}),{code:'functions/invalid-argument'});
  await assert.rejects(a.saveLecture({...lecture,id:'overlap'}),{code:'functions/already-exists'});
});

test('simultaneous overlapping inserts result in exactly one saved class', async () => {
  const results=await Promise.allSettled(['r1','r2'].map(id=>a.saveLecture({...lecture,id,day:'thu'})));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(results.find(r=>r.status==='rejected').reason.code,'functions/already-exists');
  const saved=await getDocsFromServer(collection(a.db,'users',uid,'lectures'));
  assert.equal(saved.docs.filter(row=>row.get('day')==='thu').length,1);
});

test('students cannot change another timetable or bypass schedule validation', async () => {
  await assert.rejects(getDocs(collection(b.db,'users',uid,'lectures')),{code:'permission-denied'});
  await assert.rejects(setDoc(doc(a.db,'users',uid,'lectures','invalid'),lecture),{code:'permission-denied'});
  assert.deepEqual(await once((ok,fail)=>b.watchLectures(ok,fail)),[]);
  await b.deleteLecture(lecture.id);
  assert.ok((await getDoc(doc(a.db,'users',uid,'lectures',lecture.id))).exists());
});

test('callable rejects a write without a Firebase session', async () => {
  const response = await fetch('http://127.0.0.1:5001/demo-seek/us-central1/updateLecture', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: { id: 'sample', action: 'delete' } }),
  });
  assert.equal(response.status,401);
  assert.equal((await response.json()).error.status,'UNAUTHENTICATED');
});

test('push tokens: a device can opt in and out, cannot use another owner or a malformed token, and no one can list tokens', async () => {
  const token = 'ExpoPushToken[local-test]';
  const ref = doc(a.db, 'pushTokens', token);
  const row = (owner, enabled) => ({ token, ownerId: owner, enabled, language: 'en', updatedAt: serverTimestamp() });
  await setDoc(ref, row(uid, true));
  await setDoc(ref, row(uid, false));
  const bUid = b.auth.currentUser.uid;
  await assert.rejects(setDoc(doc(b.db, ref.path), row(uid, true)), { code: 'permission-denied' });
  await setDoc(doc(b.db, ref.path), row(bUid, true));
  await assert.rejects(setDoc(doc(a.db, 'pushTokens', 'not-a-token'), { ...row(uid, true), token: 'not-a-token' }), { code: 'permission-denied' });
  await assert.rejects(setDoc(doc(a.db, 'pushTokens', 'ExpoPushToken[other]'), row(uid, true)), { code: 'permission-denied' });
  await assert.rejects(setDoc(doc(guest.db, ref.path), row('anyone', true)), { code: 'permission-denied' });
  await assert.rejects(getDocs(collection(a.db, 'pushTokens')), { code: 'permission-denied' });
  await assert.rejects(getDoc(ref), { code: 'permission-denied' });
  await assert.rejects(getDocs(collection(a.db, 'notificationDeliveries')), { code: 'permission-denied' });
});

test('push retries skip acknowledged recipients and repeated trigger calls do not resubmit them', async () => {
  const { getFirestore } = await import('firebase-admin/firestore');
  const { deliverAnnouncement } = await import('../src/pushDelivery.mjs');
  const db = getFirestore(admin), write = db.batch();
  const existing = await db.collection('pushTokens').get();
  existing.docs.forEach(row => write.delete(row.ref));
  const refs = Array.from({ length: 101 }, (_, i) => db.doc('pushTokens/ExpoPushToken[retry-' + i + ']'));
  refs.forEach(ref => write.set(ref, { token: ref.id, ownerId: uid, enabled: true, language: 'en' }));
  write.set(db.doc('pushTokens/ExpoPushToken[off]'), { token: 'ExpoPushToken[off]', ownerId: uid, enabled: false, language: 'en' });
  await write.commit();
  const notice = { facilityId: 'library', en: { title: 'Updated', body: 'Hours changed' }, ar: { title: 'تحديث', body: 'مواعيد جديدة' } };
  let calls = 0; const received = [];
  const send = async messages => {
    calls++; received.push(messages.length);
    assert.ok(messages.every(m => m.to !== 'ExpoPushToken[off]' && m.data.announcementId === 'retry-notice'));
    if (calls === 2) throw Error('temporary service failure');
    return messages.map((_, i) => ({ status: 'ok', id: 'ticket-' + calls + '-' + i }));
  };
  await assert.rejects(deliverAnnouncement({ db, id: 'retry-notice', notice, send }), /temporary/);
  assert.equal((await db.doc('notificationDeliveries/retry-notice').get()).get('status'), 'failed');
  await deliverAnnouncement({ db, id: 'retry-notice', notice, send });
  await deliverAnnouncement({ db, id: 'retry-notice', notice, send });
  assert.deepEqual(received, [100, 1, 1]);
  assert.equal((await db.doc('notificationDeliveries/retry-notice').get()).get('status'), 'submitted');
  const clean = db.batch(); [...refs, db.doc('pushTokens/ExpoPushToken[off]')].forEach(ref => clean.delete(ref)); await clean.commit();
});

test('push HTTP client treats rate limiting as retryable and invalid requests as permanent', async () => {
  const { sendExpo } = await import('../src/pushDelivery.mjs');
  await assert.rejects(sendExpo([], async () => ({ ok: false, status: 429 })), error => error.permanent === false);
  await assert.rejects(sendExpo([], async () => ({ ok: false, status: 400 })), error => error.permanent === true);
  const sent = await sendExpo([{ to: 'ExpoPushToken[x]' }], async (url, init) => {
    assert.equal(url, 'https://exp.host/--/api/v2/push/send');
    assert.equal(JSON.parse(init.body)[0].to, 'ExpoPushToken[x]');
    return { ok: true, json: async () => ({ data: [{ status: 'ok', id: 't1' }] }) };
  });
  assert.deepEqual(sent, [{ status: 'ok', id: 't1' }]);
});

test('app sign-up path: profile document, UUID lecture IDs and every campus room', async () => {
  const c = makeClient('signup');
  const { user } = await createUserWithEmailAndPassword(c.auth, 'signup@example.test', 'demo-fixture-2026');
  await setDoc(doc(c.db, 'users', user.uid), { name: 'New Student', studentId: '239489', faculty: 'ICS', email: user.email });
  await assert.rejects(setDoc(doc(c.db, 'users', user.uid), { name: 'New Student', studentId: '239489', faculty: 'ICS', email: 'other@example.test' }), { code: 'permission-denied' });
  const id = crypto.randomUUID();
  await c.saveLecture({ ...lecture, id, locationId: 'engineering-b', courseName: 'x'.repeat(140) });
  const rows = await getDocsFromServer(collection(c.db, 'users', user.uid, 'lectures'));
  assert.deepEqual(rows.docs.map(row => row.id), [id]);
  const visitor = makeClient('anonymous-visitor');
  const anon = await signInAnonymously(visitor.auth);
  await assert.rejects(setDoc(doc(visitor.db, 'users', anon.user.uid), { name: 'Visitor', studentId: '123456', faculty: 'ICS', email: null }), { code: 'permission-denied' });
});

test('crowd reports: one current vote per account, counted across students, with input and sign-in checks', async () => {
  seed();
  const crowd = name => {
    const { app } = clients.find(row => row.app.name === name);
    const functions = getFunctions(app, 'us-central1');
    try { connectFunctionsEmulator(functions, '127.0.0.1', 5001); } catch {}
    return httpsCallable(functions, 'facilityCrowd');
  };
  await crowd('A')({ facilityId: 'library', level: 'Busy' });
  await crowd('B')({ facilityId: 'library', level: 'Quiet' });
  const changed = (await crowd('B')({ facilityId: 'library', level: 'Busy' })).data;
  assert.deepEqual(changed.counts, { Quiet: 0, Moderate: 0, Busy: 2 });
  assert.equal(changed.own, 'Busy');
  assert.ok(changed.expiresInMs > 0 && changed.expiresInMs <= 30 * 60000);
  const read = (await crowd('A')({ facilityId: 'library' })).data;
  assert.equal(read.counts.Busy, 2);
  await assert.rejects(crowd('A')({ facilityId: 'library', level: 'Packed' }), { code: 'functions/invalid-argument' });
  await assert.rejects(crowd('A')({ facilityId: 'no-such-place' }), { code: 'functions/not-found' });
  const response = await fetch('http://127.0.0.1:5001/demo-seek/us-central1/facilityCrowd', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { facilityId: 'library' } }),
  });
  assert.equal(response.status, 401);
});

test('issue reports: owners can file valid reports only, and nobody can read them back', async () => {
  seed();
  const reports = collection(a.db, 'reports');
  const valid = { facilityId: 'copy-center', category: 'Maintenance', message: 'The binding machine is broken.', ownerId: uid, status: 'new', createdAt: serverTimestamp() };
  await addDoc(reports, valid);
  await assert.rejects(addDoc(reports, { ...valid, message: 'short' }));
  await assert.rejects(addDoc(reports, { ...valid, ownerId: b.auth.currentUser.uid }));
  await assert.rejects(addDoc(reports, { ...valid, facilityId: 'no-such-place' }));
  await assert.rejects(addDoc(reports, { ...valid, category: 'Gossip' }));
  await assert.rejects(addDoc(reports, { ...valid, status: 'resolved' }));
  await assert.rejects(listDocs(reports));
});
