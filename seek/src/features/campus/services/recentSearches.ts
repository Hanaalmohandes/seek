type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
type Recent = { locationId: string; searchedAt: string };

export function recentSearchStore(storage: Storage) {
  // Serialize read/modify/write so quick taps cannot drop a newer selection.
  let pending = Promise.resolve();
  function key(userId: string) { return 'seek:campus:recent:' + encodeURIComponent(userId); }
  async function read(userId: string): Promise<Recent[]> {
    const raw = await storage.getItem(key(userId));
    if (!raw) return [];
    try {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) return [];
      return value.filter(item => item && typeof item.locationId === 'string' &&
        typeof item.searchedAt === 'string').slice(0, 6);
    } catch { return []; }
  }
  return {
    async list(userId: string) { await pending; return read(userId); },
    record(userId: string, locationId: string) {
      const write = pending.then(async () => {
        const old = await read(userId);
        const next = [{ locationId, searchedAt: new Date().toISOString() },
          ...old.filter(item => item.locationId !== locationId)].slice(0, 6);
        await storage.setItem(key(userId), JSON.stringify(next));
      });
      pending = write.catch(() => {});
      return write;
    },
  };
}
