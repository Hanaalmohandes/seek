import assert from 'node:assert/strict';
import test from 'node:test';
import { routeNameError, savedRouteStore } from '../src/features/campus/services/savedRoutes.ts';

function memory() {
  const data = new Map();
  return {
    data,
    async getItem(key) { return data.get(key) ?? null; },
    async setItem(key, value) { data.set(key, value); },
  };
}
const classRoute = { from: 'gate-2', destination: 'room-h-201', name: 'Morning class' };
const library = { from: 'gps', destination: 'library', name: 'Library trip' };

test('route form validates trimmed names, boundaries and collisions without losing existing routes', async () => {
  for (const name of ['', '   ', ' x ', 'a'.repeat(41)]) assert.ok(routeNameError(name));
  for (const name of [' ab ', 'a'.repeat(40)]) assert.equal(routeNameError(name), '');
  const routes = savedRouteStore(memory());
  await routes.save('hana', { ...classRoute, name: ' Morning class ' });
  await assert.rejects(routes.save('hana', { ...library, name: 'morning CLASS' }), /another route/);
  assert.deepEqual(await routes.list('hana'), [classRoute]);
});

test('saved gate, room and GPS choices survive reopening, renaming and removal within each profile', async () => {
  const disk = memory();
  const first = savedRouteStore(disk);
  await Promise.all([first.save('hana', classRoute), first.save('hana', library)]);
  await first.save('maya', library);
  const reopened = savedRouteStore(disk);
  assert.deepEqual(await reopened.list('hana'), [library, classRoute]);
  const renamed = { ...classRoute, name: 'First lecture' };
  await reopened.save('hana', renamed);
  await reopened.remove('hana', library);
  assert.deepEqual(await reopened.list('hana'), [renamed]);
  assert.deepEqual(await reopened.list('maya'), [library]);
});

test('a failed write can be retried and concurrent repeated saves keep one entry', async () => {
  const disk = memory();
  let fail = true;
  const routes = savedRouteStore({ ...disk, async setItem(key, value) {
    if (fail) { fail = false; throw new Error('Storage unavailable'); }
    await disk.setItem(key, value);
  }});
  await assert.rejects(routes.save('hana', classRoute), /Storage unavailable/);
  assert.deepEqual(await routes.list('hana'), []);
  await Promise.all([routes.save('hana', classRoute), routes.save('hana', classRoute)]);
  assert.deepEqual(await routes.list('hana'), [classRoute]);
});

test('invalid stored data is preserved and reported on load or update', async () => {
  const disk = memory();
  const routes = savedRouteStore(disk);
  await routes.save('hana', classRoute);
  const [key] = disk.data.keys();
  disk.data.set(key, '[{"name":1}]');
  await assert.rejects(routes.list('hana'), /could not be read/);
  await assert.rejects(routes.save('hana', library), /could not be read/);
  assert.equal(disk.data.get(key), '[{"name":1}]');
});
