import { ROOMS, searchRooms } from '../src/features/campus/data/rooms.ts';
import { readStartCode } from '../src/features/campus/utils/qrStart.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDINGS, EDGES, METRES_PER_UNIT, NODES, START_POINTS } from '../src/features/campus/data/campus.ts';
import { LOCATIONS } from '../src/features/campus/data/locations.ts';
import { walkingRoute } from '../src/features/campus/utils/walkingRoute.ts';
import { searchCampus } from '../src/features/campus/utils/search.ts';
import { CAMPUS_PLACE, mapsCampusSearch, mapsToCampus, mapsToEntrance } from '../src/features/campus/utils/mapsDirections.ts';
import { recentSearchStore } from '../src/features/campus/services/recentSearches.ts';

const library = BUILDINGS.find(b => b.id === '9');
const route = (start, end, edges = EDGES) => walkingRoute(start, end, NODES, edges, METRES_PER_UNIT);
const matches = (q, type = null) => searchCampus(LOCATIONS, BUILDINGS, q, type).map(row => row.place.id);

test('matches catalog text and building codes, ignoring case and extra spaces', () => {
  assert.deepEqual(matches('  BUILDING   9  ', 'office'), ['student-union']);
  assert.ok(matches('DENTAL', 'lab').includes('dental-labs'));
  assert.deepEqual(matches('no-matching-campus-place'), []);
});

test('each campus route follows connected walkway edges between its selected endpoints', () => {
  const links = new Set(EDGES.flatMap(([a,b]) => [a + ':' + b, b + ':' + a]));
  for (const start of START_POINTS) {
    for (const dest of BUILDINGS) {
      const result = route(start, dest);
      assert.equal(result.points[0].id, start.nodeId);
      assert.equal(result.points.at(-1).id, dest.entranceNode);
      result.points.slice(1).forEach((p, i) => assert.ok(links.has(result.points[i].id + ':' + p.id)));
      assert.equal(result.steps.reduce((sum, step) => sum + step.metres, 0), result.metres);
    }
  }
  assert.notEqual(route(START_POINTS[0], library).metres, route(START_POINTS[1], library).metres);
  assert.equal(route(START_POINTS.find(p => p.nodeId === library.entranceNode), library).metres, 0);
  assert.equal(route(START_POINTS[0], library, []), null);
});

test('history survives a new store, handles overlapping writes, and isolates students', async () => {
  const data = new Map();
  const disk = { async getItem(k) { return data.get(k) ?? null; }, async setItem(k,v) { data.set(k,v); } };
  const store = recentSearchStore(disk);
  await Promise.all(['ics','library','ics'].map(id => store.record('student-A', id)));
  const reloaded = recentSearchStore(disk);
  assert.deepEqual((await reloaded.list('student-A')).map(r => r.locationId), ['ics','library']);
  assert.deepEqual(await reloaded.list('student-B'), []);
  for (let n = 0; n < 8; n++) await reloaded.record('student-A', String(n));
  assert.equal((await reloaded.list('student-A')).length, 6);
});

test('a failed history write can be retried and corrupt history recovers', async () => {
  let value = 'broken JSON';
  let failOnce = true;
  const store = recentSearchStore({
    async getItem() { return value; },
    async setItem(k, next) {
      if (failOnce) { failOnce = false; throw new Error('Storage unavailable'); }
      value = next;
    }
  });
  assert.deepEqual(await store.list('student'), []);
  await assert.rejects(store.record('student','library'));
  await store.record('student','library');
  assert.equal((await store.list('student'))[0].locationId, 'library');
});

test('Google links go to campus or a verified entrance, never to a guessed building', () => {
  const toCampus = new URL(mapsToCampus(30.1, 31.6));
  assert.equal(toCampus.hostname, 'www.google.com');
  assert.equal(toCampus.searchParams.get('origin'), '30.1,31.6');
  assert.equal(toCampus.searchParams.get('destination'), CAMPUS_PLACE);
  assert.equal(toCampus.searchParams.get('travelmode'), 'walking');
  const entrance = new URL(mapsToEntrance(30.1, 31.6, { latitude: 30.2, longitude: 31.7, source: 'synthetic test fixture', checkedOn: '2026-12-04', placeId: 'test-place' }));
  assert.equal(entrance.searchParams.get('destination'), '30.2,31.7');
  assert.equal(entrance.searchParams.get('destination_place_id'), 'test-place');
  assert.throws(() => mapsToEntrance(30.1, 31.6, { latitude: 30.2, longitude: 31.7, source: '', checkedOn: '' }));
  assert.throws(() => mapsToCampus(NaN, 31.6));
  assert.equal(new URL(mapsCampusSearch()).searchParams.get('query'), CAMPUS_PLACE);
  assert.ok(!toCampus.href.includes('Library'));
});

test('room search accepts timetable codes with different spacing, punctuation and case', () => {
  for (const query of ['H-201', 'h201', ' h 201 ']) {
    assert.deepEqual(searchRooms(query).map(room => room.id), ['room-h-201']);
  }
  assert.deepEqual(searchRooms('H Lab').map(room => room.code), ['H Lab 1', 'H Lab 3']);
  assert.deepEqual(searchRooms('H-999'), []);
  assert.deepEqual(searchRooms('   '), []);
  for (const room of ROOMS) {
    assert.ok(LOCATIONS.some(place => place.id === room.locationId));
  }
});

test('only exact Seek codes for catalog origins select a starting point', () => {
  for (const start of START_POINTS) assert.equal(readStartCode('SEEK:START:1:' + start.id, START_POINTS), start);
  for (const invalid of ['gate-2', 'https://example.com', 'SEEK:START:1:gate-99', 'SEEK:START:2:gate-2', 'SEEK:START:1:gate-2?extra']) {
    assert.equal(readStartCode(invalid, START_POINTS), undefined);
  }
});

test('Gate 2 QR and room H-201 resolve to a route ending at Building H', () => {
  const gate = readStartCode('SEEK:START:1:gate-2', START_POINTS);
  const room = searchRooms('h201')[0];
  const place = LOCATIONS.find(row => row.id === room.locationId);
  const building = BUILDINGS.find(row => row.id === place.buildingId);
  assert.equal(building.id, 'H');
  const result = route(gate, building);
  assert.equal(result.points[0].id, 'gate-2');
  assert.equal(result.points.at(-1).id, building.entranceNode);
});

test('weighted routes choose the shorter distance rather than fewer edges', () => {
  const nodes=[{id:'a',x:0,y:0},{id:'b',x:0,y:100},{id:'c',x:1,y:0},{id:'d',x:2,y:0},{id:'z',x:3,y:0}];
  const start={id:'a',label:'A',nodeId:'a'}, destination={...library,entranceNode:'z'};
  const route=walkingRoute(start,destination,nodes,[['a','b'],['b','z'],['a','c'],['c','d'],['d','z']],1);
  assert.deepEqual(route.points.map(p=>p.id),['a','c','d','z']);
  assert.equal(route.metres,3);
  assert.equal(walkingRoute(start,destination,nodes,[['a','missing']],1),null);
});

test('backend accepts every campus location the lecture form offers', async () => {
  const { readFile } = await import('node:fs/promises');
  const backendIds = JSON.parse(await readFile(new URL('../backend/src/location-ids.json', import.meta.url), 'utf8'));
  assert.deepEqual([...backendIds].sort(), LOCATIONS.map(place => place.id).sort());
});
test('FR1: a search over every campus place and room returns well within 1 second', () => {
  const started = performance.now();
  for (const query of ['library', 'H', '9', 'ics', 'lab', 'H-201', 'zzz']) { searchCampus(LOCATIONS, BUILDINGS, query, null); searchRooms(query); }
  assert.ok(performance.now() - started < 1000);
});
