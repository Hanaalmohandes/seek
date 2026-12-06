import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleStore, validateLecture } from '../src/features/schedule/services/scheduleStore.ts';
import { calendarEvent, syncGoogleCalendar } from '../src/features/schedule/services/googleCalendar.ts';
const base = { id: 'one', courseCode: 'CS 301', courseName: 'Mobile', type: 'lecture', locationId: 'ics', room: 'H-201', day: 'sun', start: '09:00', end: '10:00', lecturer: '', reminderMinutes: 30 };
const memory = () => { const map=new Map(); return { async getItem(k){return map.get(k)??null}, async setItem(k,v){map.set(k,v)} }; };
test('lecture create, edit and delete survive reopening and isolate local profiles', async () => {
  const storage=memory(), first=scheduleStore(storage,['ics']);
  await first.save('hana',base);
  const reopened=scheduleStore(storage,['ics']);
  assert.equal((await reopened.list('hana'))[0].courseName,'Mobile');
  assert.deepEqual(await reopened.list('maya'),[]);
  await reopened.save('hana',{...base, courseName:'Updated', start:'10:00',end:'11:00'});
  assert.equal((await reopened.list('hana'))[0].courseName,'Updated');
  await reopened.remove('hana','one');
  assert.deepEqual(await reopened.list('hana'),[]);
});
test('validation checks actual fields and permits adjacent classes while rejecting overlap', async () => {
  const store=scheduleStore(memory(),['ics']);
  assert.ok(validateLecture({...base,courseName:' '},[],['ics']).course);
  assert.ok(validateLecture({...base,start:'25:00'},[],['ics']).time);
  assert.ok(validateLecture({...base,locationId:'unknown'},[],['ics']).room);
  await store.save('hana',base);
  await assert.rejects(store.save('hana',{...base,id:'two',start:'09:30',end:'10:30'}),/Overlaps/);
  await store.save('hana',{...base,id:'two',start:'10:00',end:'11:00'});
  assert.equal((await store.list('hana')).length,2);
});
test('concurrent conflicting saves are serialized and failed writes leave existing data intact', async () => {
  const storage=memory(), store=scheduleStore(storage,['ics']);
  const settled=await Promise.allSettled([store.save('hana',base),store.save('hana',{...base,id:'two'})]);
  assert.equal(settled.filter(x=>x.status==='fulfilled').length,1);
  const failing=scheduleStore({...storage,async setItem(){throw Error('disk failure')}},['ics']);
  await assert.rejects(failing.remove('hana','one'),/disk failure/);
  assert.equal((await store.list('hana')).length,1);
});
test('calendar uses Cairo timezone, weekly recurrence and stable IDs across edits', () => {
  const now=new Date('2026-12-04T12:00:00Z');
  const event=calendarEvent(base,'hana',now);
  assert.equal(event.start.dateTime,'2026-12-06T09:00:00');
  assert.equal(event.start.timeZone,'Africa/Cairo');
  assert.deepEqual(event.recurrence,['RRULE:FREQ=WEEKLY;BYDAY=SU']);
  assert.equal(event.id,calendarEvent({...base,courseName:'Changed'},'hana',now).id);
  assert.notEqual(event.id,calendarEvent(base,'maya',now).id);
});
test('calendar sync creates missing events and only removes obsolete Seek events', async () => {
  const calls=[];
  const request=async(url,options)=>{
    calls.push({url,...options});
    if(options.method==='GET')return {ok:true,status:200,json:async()=>({items:[
      {id:'old',extendedProperties:{private:{seekApp:'seek-v1'}}},
      {id:'personal',extendedProperties:{private:{seekApp:'other'}}},
    ]})};
    if(options.method==='PUT')return {ok:false,status:404};
    return {ok:true,status:200};
  };
  assert.equal(await syncGoogleCalendar([base],'hana','test-token',request),1);
  assert.equal(calls.filter(x=>x.method==='POST').length,1);
  assert.deepEqual(calls.filter(x=>x.method==='DELETE').map(x=>x.url.split('/').at(-1)),['old']);
  await assert.rejects(syncGoogleCalendar([base],'hana','expired',async()=>({ok:false,status:401})),/authorization/);
});

test('resync preserves the first occurrence date of an existing weekly lecture', async () => {
  const existing=calendarEvent(base,'hana',new Date('2026-11-01T12:00:00Z'));
  let updated;
  await syncGoogleCalendar([base],'hana','token',async(url,options)=>{
    if(options.method==='GET')return {ok:true,status:200,json:async()=>({items:[existing]})};
    updated=JSON.parse(options.body);
    return {ok:true,status:200};
  });
  assert.equal(updated.start.dateTime,existing.start.dateTime);
});


import { reminderTrigger } from '../src/features/schedule/utils/reminderTime.ts';
import { fetchUpcomingHolidays, toHolidayFailure } from '../src/features/schedule/services/holidays.ts';
test('Mohanad cases: valid lecture, end before start, overlap with CS 310', () => {
  const existing = [{ ...base, id: 'a', courseCode: 'CS 310', courseName: 'Distributed Systems', day: 'mon', start: '10:00', end: '11:30' }];
  const draft = { ...base, id: 'b', day: 'mon', start: '12:00', end: '13:30' };
  assert.deepEqual(validateLecture(draft, existing, ['ics']), {});
  assert.ok(validateLecture({ ...draft, start: '11:00', end: '10:30' }, existing, ['ics']).time);
  assert.match(validateLecture({ ...draft, start: '09:00', end: '10:30' }, existing, ['ics']).overlap, /CS 310/);
});
test('reminderTrigger: before the lecture, off when null, previous day before midnight', () => {
  assert.deepEqual(reminderTrigger({ day: 'sun', start: '09:00', reminderMinutes: 15 }), { weekday: 1, hour: 8, minute: 45 });
  assert.equal(reminderTrigger({ day: 'sun', start: '09:00', reminderMinutes: null }), null);
  assert.deepEqual(reminderTrigger({ day: 'sun', start: '00:10', reminderMinutes: 30 }), { weekday: 7, hour: 23, minute: 40 });
  assert.deepEqual(reminderTrigger({ day: 'thu', start: '00:30', reminderMinutes: 60 }), { weekday: 4, hour: 23, minute: 30 });
});
test('public holidays: no key, offline, API error and a parsed response', async () => {
  await assert.rejects(fetchUpcomingHolidays(3, ''), /no-key/);
  await assert.rejects(fetchUpcomingHolidays(3, 'k', async () => { throw new Error('net'); }), /offline/);
  await assert.rejects(fetchUpcomingHolidays(3, 'k', async () => new Response('', { status: 500 })), /api/);
  let asked = '';
  const rows = await fetchUpcomingHolidays(2, 'k', async url => { asked = String(url); return Response.json({ items: [{ id: 'x', summary: 'Revolution Day', start: { date: '2027-01-25' } }, { id: 'y', start: { dateTime: '2027-04-20T00:00:00Z' } }] }); });
  assert.match(asked, /maxResults=2/);
  assert.deepEqual(rows, [{ id: 'x', name: 'Revolution Day', date: '2027-01-25' }, { id: 'y', name: 'Holiday', date: '2027-04-20' }]);
  assert.equal(toHolidayFailure(new Error('weird')), 'api');
});
import { nextLectureId } from '../src/features/schedule/utils/week.ts';
test('report 5.3: the next class today is marked, finished classes are not', () => {
  const rows = [{ id: 'a', day: 'sun', start: '09:00', end: '10:00' }, { id: 'b', day: 'sun', start: '11:00', end: '12:00' }, { id: 'c', day: 'mon', start: '08:00', end: '09:00' }];
  assert.equal(nextLectureId(rows, new Date(2026, 11, 6, 9, 30)), 'a');
  assert.equal(nextLectureId(rows, new Date(2026, 11, 6, 10, 30)), 'b');
  assert.equal(nextLectureId(rows, new Date(2026, 11, 6, 13, 0)), null);
  assert.equal(nextLectureId(rows, new Date(2026, 11, 4, 9, 0)), null);
});
test('FR6: each problem gets its own message', () => {
  const v = l => validateLecture({ ...base, ...l }, [], ['ics']);
  assert.equal(v({ courseName: '' }).course, 'Enter the course code and name.');
  assert.equal(v({ room: '' }).room, 'Enter a room.');
  assert.match(v({ locationId: 'nowhere' }).room, /isn’t on the campus map/);
  assert.equal(v({ start: '11:00', end: '10:30' }).time, 'End time must be after the start time.');
  assert.ok(v({ reminderMinutes: 7 }).reminder);
  const both = v({ courseName: '', reminderMinutes: 7 });
  assert.ok(both.course && both.reminder);
  assert.equal(validateLecture({ ...base, id: 'n', start: '09:30', end: '10:30' }, [{ ...base, courseName: 'Mobile' }], ['ics']).overlap, 'Overlaps with CS 301 Mobile, Sun 09:00 – 10:00.');
});
