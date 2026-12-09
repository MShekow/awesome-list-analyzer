import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  store: {} as Record<string, unknown>,
  sync: vi.fn(),
  localSet: vi.fn(),
}));

vi.mock('wxt/browser', () => ({
  browser: {
    storage: {
      sync: { get: h.sync, set: h.sync },
      local: {
        get: async (k: string) => ({ [k]: h.store[k] }),
        set: async (o: Record<string, unknown>) => { h.localSet(o); Object.assign(h.store, o); },
      },
    },
  },
}));

import { DEFAULT_SETTINGS } from './messages';
import { readSettings, writeSettings } from './settings';

beforeEach(() => {
  for (const k of Object.keys(h.store)) delete h.store[k];
  h.sync.mockClear();
  h.localSet.mockClear();
});

describe('settings', () => {
  it('REQ-27/INV-2: thresholds round-trip through storage.local only', async () => {
    const tuning = {
      health: { healthyMaxDays: 30, agingMaxDays: 90 },
      popularity: { thresholds: [10, 20, 30, 40] as [number, number, number, number] },
    };
    await writeSettings(tuning);
    expect(await readSettings()).toMatchObject(tuning);
    expect(h.store['ala:settings']).toMatchObject(tuning);
    expect(h.localSet).toHaveBeenCalled();
    expect(h.sync).not.toHaveBeenCalled();
  });
  it('stale stored shape falls back to default health, popularity and hiding', async () => {
    h.store['ala:settings'] = {
      version: 1, pat: 'x', health: { healthyMaxMonths: 3, agingMaxMonths: 9 },
      popularity: { knownMinStars: 100, popularMinStars: 1001 }, hiding: { health: 'bad' },
    };
    const s = await readSettings();
    expect(s.health).toEqual(DEFAULT_SETTINGS.health);
    expect(s.popularity).toEqual(DEFAULT_SETTINGS.popularity);
    expect(s.hiding).toEqual(DEFAULT_SETTINGS.hiding);
  });
  it('cacheHours defaults to 24, keeps valid values, repairs bad ones', async () => {
    expect((await readSettings()).cacheHours).toBe(24);
    h.store['ala:settings'] = { cacheHours: 0 };
    expect((await readSettings()).cacheHours).toBe(0);
    for (const bad of [-1, 'x', NaN, null]) {
      h.store['ala:settings'] = { cacheHours: bad };
      expect((await readSettings()).cacheHours).toBe(24);
    }
  });
});
