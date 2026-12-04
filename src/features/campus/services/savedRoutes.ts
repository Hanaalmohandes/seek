import type { CampusStorage } from './recentSearches';

export type SavedRoute = { name: string; from: string; destination: string };
export function routeNameError(name: string) {
  const length = name.trim().length;
  return length < 2 || length > 40 ? 'Enter a route name with 2–40 characters.' : '';
}
export function sameJourney(a: Pick<SavedRoute, 'from' | 'destination'>, b: Pick<SavedRoute, 'from' | 'destination'>) {
  return a.from === b.from && a.destination === b.destination;
}

export class RouteFormError extends Error {}

export function savedRouteStore(storage: CampusStorage) {
  let pending = Promise.resolve();
  function key(owner: string) {
    if (!owner.trim()) throw new Error('Student profile unavailable.');
    return 'seek:campus:saved-routes:v1:' + encodeURIComponent(owner);
  }
  async function read(owner: string): Promise<SavedRoute[]> {
    const raw = await storage.getItem(key(owner));
    if (raw === null) return [];
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows) || !rows.every(row => row && typeof row.name === 'string' &&
      typeof row.from === 'string' && typeof row.destination === 'string')) {
      throw new Error('Saved routes could not be read.');
    }
    return rows;
  }
  function change(owner: string, update: (rows: SavedRoute[]) => SavedRoute[]) {
    const operation = pending.then(async () => {
      const next = update(await read(owner));
      await storage.setItem(key(owner), JSON.stringify(next));
      return next;
    });
    pending = operation.then(() => {}, () => {});
    return operation;
  }
  return {
    async list(owner: string) { await pending; return read(owner); },
    save(owner: string, route: SavedRoute) {
      return change(owner, rows => {
        const name = route.name.trim();
        const invalid = routeNameError(name);
        if (invalid) throw new RouteFormError(invalid);
        const others = rows.filter(row => !sameJourney(row, route));
        if (others.some(row => row.name.toLowerCase() === name.toLowerCase())) {
          throw new RouteFormError('This name is used by another route. Choose another name.');
        }
        return [{ ...route, name }, ...others];
      });
    },
    remove(owner: string, route: SavedRoute) {
      return change(owner, rows => rows.filter(row => !sameJourney(row, route)));
    },
  };
}
