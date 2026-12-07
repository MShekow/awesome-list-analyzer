import { describe, expect, it } from 'vitest';
import { classify } from './classify';
import { DEFAULT_SETTINGS, type HealthSignals } from './messages';

const now = new Date('2026-12-04T00:00:00Z');
const sig = (o: Partial<HealthSignals>): HealthSignals => ({
  resolved: 'a/b', archived: false, lastCommit: '2026-12-01T00:00:00Z', stars: 0,
  openIssues: 0, openPRs: 0, latestRelease: null, ...o,
});
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const health = (lastCommit: string | null, archived = false) =>
  classify(sig({ lastCommit, archived }), DEFAULT_SETTINGS, now).health;

describe('classify', () => {
  it('archived recent repo is dead', () => expect(health(ago(1), true)).toBe('dead'));
  it('health bands at 89, 90, 270, 271 days', () => {
    expect([89, 90, 270, 271].map((d) => health(ago(d)))).toEqual(['healthy', 'aging', 'aging', 'dead']);
  });
  it('null commit is unknown with popularity kept', () => {
    expect(classify(sig({ lastCommit: null, stars: 5000 }), DEFAULT_SETTINGS, now)).toEqual({
      health: 'unknown', popularity: 3,
    });
  });
  it('popularity levels', () => {
    const p = (stars: number) => classify(sig({ stars }), DEFAULT_SETTINGS, now).popularity;
    expect([99, 100, 999, 1000, 9999, 10000, 49999, 50000].map(p)).toEqual([1, 2, 2, 3, 3, 4, 4, 5]);
  });
  it('respects custom settings', () => {
    const s = { ...DEFAULT_SETTINGS, health: { healthyMaxDays: 10, agingMaxDays: 20 } };
    expect(classify(sig({ lastCommit: ago(30) }), s, now).health).toBe('dead');
  });
});
