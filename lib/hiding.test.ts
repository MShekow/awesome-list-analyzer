import { describe, expect, it } from 'vitest';
import { entryMode, normalizeHiding } from './hiding';
import { DEFAULT_SETTINGS, type Hiding } from './messages';

const base = DEFAULT_SETTINGS.hiding;
const mk = (p: Partial<Hiding>): Hiding => ({ ...base, ...p });

describe('entryMode', () => {
  it('REQ-17: health from Aging hides Aging and Dead', () => {
    const h = mk({ health: { mode: 'hide', from: 'aging' } });
    expect(['healthy', 'aging', 'dead'].map((x) => entryMode({ health: x as any, popularity: null }, h)))
      .toEqual(['show', 'hide', 'hide']);
  });
  it('REQ-17: health from Dead dims only Dead', () => {
    const h = mk({ health: { mode: 'dim', from: 'dead' } });
    expect(['aging', 'dead'].map((x) => entryMode({ health: x as any, popularity: null }, h))).toEqual(['show', 'dim']);
  });
  it('REQ-19: popularity up to two stars', () => {
    const h = mk({ popularity: { mode: 'dim', upTo: 2 } });
    expect([1, 2, 3].map((p) => entryMode({ health: 'healthy', popularity: p as any }, h))).toEqual(['dim', 'dim', 'show']);
  });
  it('REQ-20: unknown health follows not-analyzed', () => {
    const h = mk({ notAnalyzed: { mode: 'hide' } });
    expect(entryMode({ health: 'unknown', popularity: null }, h)).toBe('hide');
  });
  it('REQ-22: strongest wins', () => {
    const h = mk({ health: { mode: 'dim', from: 'dead' }, popularity: { mode: 'hide', upTo: 1 } });
    expect(entryMode({ health: 'dead', popularity: 1 }, h)).toBe('hide');
  });
  it('REQ-21: defaults show everything; malformed falls back', () => {
    expect(entryMode({ health: 'dead', popularity: 1 }, base)).toBe('show');
    expect(normalizeHiding({ health: 1 })).toEqual(base);
    expect(normalizeHiding(undefined)).toEqual(base);
  });
});
