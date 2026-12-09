import { describe, expect, it } from 'vitest';
import { formatStars, levelRangeText, truncateWords } from './format';

describe('formatStars', () => {
  it.each([
    [0, '0'], [200, '200'], [999, '999'], [1000, '1k'], [3200, '3k'], [49999, '49k'],
    [999999, '999k'], [1_000_000, '1M'], [1_500_000, '1.5M'], [2_049_999, '2M'], [1_999_999, '1.9M'],
  ])('%i -> %s', (n, s) => expect(formatStars(n)).toBe(s));
});

describe('levelRangeText', () => {
  const t = [100, 1000, 10000, 50000];
  it('ranges', () => {
    expect(levelRangeText(1, t)).toBe('Fewer than 100 stars.');
    expect(levelRangeText(3, t)).toBe('1,000 to 9,999 stars.');
    expect(levelRangeText(5, t)).toBe('50,000 stars or more.');
  });
});

describe('truncateWords', () => {
  it('keeps short text and cuts long text to N words plus an ellipsis', () => {
    expect(truncateWords('a  b c', 10)).toBe('a b c');
    expect(truncateWords('1 2 3 4 5 6 7 8 9 10', 10)).toBe('1 2 3 4 5 6 7 8 9 10');
    expect(truncateWords('1 2 3 4 5 6 7 8 9 10 11', 10)).toBe('1 2 3 4 5 6 7 8 9 10…');
  });
});
