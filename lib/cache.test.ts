import { describe, expect, it } from 'vitest';
import { createCache, type StorageLike } from './cache';

function fakeStorage(): StorageLike & { store: Record<string, unknown> } {
  const store: Record<string, unknown> = {};
  return {
    store,
    get: async (keys) => (keys === null ? { ...store } : Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]]))),
    set: async (items) => void Object.assign(store, items),
    remove: async (keys) => void keys.forEach((k) => delete store[k]),
  };
}

describe('cache', () => {
  it('returns fresh entries and skips expired or missing', async () => {
    const s = fakeStorage();
    let t = 1000;
    const c = createCache(s, () => t);
    await c.set('repo', [['a/b', { n: 1 }]]);
    t = 1500;
    expect([...(await c.get('repo', ['a/b', 'c/d'], 1000))]).toEqual([['a/b', { n: 1 }]]);
    t = 2000;
    expect((await c.get('repo', ['a/b'], 1000)).size).toBe(0);
  });
  it('kinds are separate', async () => {
    const c = createCache(fakeStorage(), () => 0);
    await c.set('contributors', [['a/b', 5]]);
    expect((await c.get('repo', ['a/b'], 10)).size).toBe(0);
    expect((await c.get('contributors', ['a/b'], 10)).get('a/b')).toBe(5);
  });
  it('clear removes only cache keys', async () => {
    const s = fakeStorage();
    const c = createCache(s, () => 0);
    s.store['ala:settings'] = { pat: 'x' };
    await c.set('repo', [['a/b', 1]]);
    await c.set('contributors', [['a/b', 1]]);
    await c.clear();
    expect(Object.keys(s.store)).toEqual(['ala:settings']);
  });
});
