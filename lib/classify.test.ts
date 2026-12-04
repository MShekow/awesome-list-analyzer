import { describe, expect, it } from 'vitest';
import { classify } from './classify';
import { DEFAULT_SETTINGS, type HealthSignals } from './messages';

const now = new Date('2026-12-04T00:00:00Z');
const sig = (o: Partial<HealthSignals>): HealthSignals => ({
  resolved: 'a/b', archived: false, lastCommit: '2026-12-01T00:00:00Z', stars: 0,
  openIssues: 0, openPRs: 0, latestRelease: null, ...o,
});
const health = (lastCommit: string | null, archived = false) =>
  classify(sig({ lastCommit, archived }), DEFAULT_SETTINGS, now).health;

describe('classify', () => {
  it('archived recent repo is dead', () => expect(health('2026-12-01T00:00:00Z', true)).toBe('dead'));
  it('health bands at 3, 3.1, 9, 9.1 months', () => {
    expect(health('2026-09-04T00:00:00Z')).toBe('healthy');
    expect(health('2026-09-01T00:00:00Z')).toBe('aging');
    expect(health('2026-03-04T00:00:00Z')).toBe('aging');
    expect(health('2026-03-01T00:00:00Z')).toBe('dead');
  });
  it('null commit is unknown with popularity kept', () => {
    expect(classify(sig({ lastCommit: null, stars: 5000 }), DEFAULT_SETTINGS, now)).toEqual({
      health: 'unknown', popularity: 'popular',
    });
  });
  it('popularity bands', () => {
    const p = (stars: number) => classify(sig({ stars }), DEFAULT_SETTINGS, now).popularity;
    expect([99, 100, 1000, 1001].map(p)).toEqual(['niche', 'known', 'known', 'popular']);
  });
  it('respects custom settings', () => {
    const s = { ...DEFAULT_SETTINGS, health: { healthyMaxMonths: 1, agingMaxMonths: 2 } };
    expect(classify(sig({ lastCommit: '2026-09-04T00:00:00Z' }), s, now).health).toBe('dead');
  });
});
