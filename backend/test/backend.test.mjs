import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { initializeApp, deleteApp } from 'firebase/app';
import { initializeApp as adminApp, deleteApp as deleteAdmin } from 'firebase-admin/app';
import { getAuth as adminAuth } from 'firebase-admin/auth';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, getDocs, getDocsFromServer, setDoc, collection, Timestamp, serverTimestamp, terminate } from 'firebase/firestore';
import { getBytes, ref } from 'firebase/storage';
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
  const start=Timestamp.now(), end=Timestamp.fromMillis(start.toMillis()+3600000);
  const closure={...notice,type:'Closure',closureStart:start,closureEnd:end};
  await setDoc(doc(b.db,'announcements/timed-closure'),closure);
  await assert.rejects(setDoc(doc(b.db,'announcements/reversed-window'),{...closure,closureEnd:start}),{code:'permission-denied'});
  await assert.rejects(setDoc(doc(b.db,'announcements/partial-window'),{...notice,type:'Closure',closureStart:start}),{code:'permission-denied'});
  await assert.rejects(setDoc(doc(a.db,'announcements/student-closure'),closure),{code:'permission-denied'});
  await assert.rejects(setDoc(doc(b.db,'announcements/invalid'),{...notice,facilityId:'missing'}), {code:'permission-denied'});
});

test('profile is private, uses the Auth email and permits only approved fields', async () => {
  const profile={name:'Demo Student',faculty:'ICS',studentId:'123456',email:a.auth.currentUser.email};
  await a.saveProfile(profile);
  assert.equal((await a.loadProfile()).studentId,'123456');
  await assert.rejects(getDoc(doc(b.db,'users',uid)), {code:'permission-denied'});
  await assert.rejects(a.saveProfile({maintainer:true}), {code:'permission-denied'});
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
  // The caller can only address their own timetable, even when reusing a lecture ID.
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

test('valid facility reports are accepted and other students cannot read or forge reports',async()=>{
  const issue={ownerId:uid,facilityId:'library',category:'Maintenance',message:'Broken desk in the reading room',status:'new',createdAt:serverTimestamp()};
  const report=doc(a.db,'reports/maintenance-test');
  await setDoc(report,issue);
  await assert.rejects(getDoc(doc(b.db,report.path)),{code:'permission-denied'});
  for(const [id, change] of [['short',{message:'short'}],['spaces',{message:'           '}],['spoof',{ownerId:'other'}],['not-found',{facilityId:'missing'}]]) {
    await assert.rejects(setDoc(doc(a.db,'reports/'+id),{...issue,...change}),{code:'permission-denied'});
  }
});
test('device opt-in can be disabled only by its owner and tokens cannot be listed by students',async()=>{
  const token='ExpoPushToken[local-test]';
  const ref=doc(a.db,'pushTokens',token);
  await setDoc(ref,{token,ownerId:uid,enabled:true,language:'en',updatedAt:serverTimestamp()});
  await setDoc(ref,{enabled:false,updatedAt:serverTimestamp()},{merge:true});
  await assert.rejects(setDoc(doc(b.db,ref.path),{enabled:true,updatedAt:serverTimestamp()},{merge:true}),{code:'permission-denied'});
  await assert.rejects(getDocs(collection(b.db,'pushTokens')),{code:'permission-denied'});
});

test('crowd reports count distinct current accounts, replace a vote, expire and protect identities',async()=>{
  const {getFunctions,httpsCallable}=await import('firebase/functions');
  const {getFirestore,Timestamp:AdminTime}=await import('firebase-admin/firestore');
  const call=(client,data)=>httpsCallable(getFunctions(client.auth.app),'facilityCrowd')(data).then(result=>result.data);
  const place={facilityId:'library'};
  await assert.rejects(call(guest,place),{code:'functions/unauthenticated'});
  await assert.rejects(call(a,{...place,level:'crowded-ish'}),{code:'functions/invalid-argument'});
  await assert.rejects(call(a,{facilityId:'missing-place',level:'Busy'}),{code:'functions/not-found'});
  await call(a,{...place,level:'Quiet'});
  assert.deepEqual((await call(a,{...place,level:'Busy'})).counts,{Quiet:0,Moderate:0,Busy:1});
  const second=await call(b,{...place,level:'Quiet'});
  assert.deepEqual(second.counts,{Quiet:1,Moderate:0,Busy:1});
  assert.equal(second.own,'Quiet');
  assert.ok(!JSON.stringify(second).includes(uid));
  await assert.rejects(getDocs(collection(b.db,'facilities/library/crowdReports')),{code:'permission-denied'});
  await assert.rejects(setDoc(doc(b.db,'facilities/library/crowdReports',uid),{level:'Busy'}),{code:'permission-denied'});
  await getFirestore(admin).doc('facilities/library/crowdReports/'+uid).update({reportedAt:AdminTime.fromMillis(Date.now()-31*60000)});
  const current=await call(a,place);
  assert.equal(current.own,null);assert.deepEqual(current.counts,{Quiet:1,Moderate:0,Busy:0});
});
