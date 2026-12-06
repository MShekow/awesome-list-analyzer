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

import { readSettings, writeSettings } from './settings';

beforeEach(() => {
  for (const k of Object.keys(h.store)) delete h.store[k];
  h.sync.mockClear();
  h.localSet.mockClear();
});

describe('settings', () => {
  it('REQ-27/INV-2: thresholds round-trip through storage.local only', async () => {
    const tuning = {
      health: { healthyMaxMonths: 1, agingMaxMonths: 9 },
      popularity: { knownMinStars: 100, popularMinStars: 5000 },
    };
    await writeSettings(tuning);
    expect(await readSettings()).toMatchObject(tuning);
    expect(h.store['ala:settings']).toMatchObject(tuning);
    expect(h.localSet).toHaveBeenCalled();
    expect(h.sync).not.toHaveBeenCalled();
  });
});
