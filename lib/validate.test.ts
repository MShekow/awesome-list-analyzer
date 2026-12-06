import { describe, expect, it } from 'vitest';
import { validateTuning } from './validate';

const ok = { healthyMaxMonths: 1, agingMaxMonths: 9, knownMinStars: 100, popularMinStars: 5000 };

describe('validateTuning', () => {
  it('REQ-27: valid values are cleaned', () => {
    expect(validateTuning({ healthyMaxMonths: '1', agingMaxMonths: '9', knownMinStars: '100', popularMinStars: '5000' })).toEqual({
      health: { healthyMaxMonths: 1, agingMaxMonths: 9 },
      popularity: { knownMinStars: 100, popularMinStars: 5000 },
    });
  });
  it('REQ-27: aging <= healthy names Aging months', () => {
    expect(validateTuning({ ...ok, agingMaxMonths: 1 })).toMatchObject({ field: 'Aging months' });
  });
  it('REQ-27: popular <= known names Popular stars', () => {
    expect(validateTuning({ ...ok, popularMinStars: 100 })).toMatchObject({ field: 'Popular stars' });
  });
  it.each([0, -1, '', 1.5, '2.5', 'abc', null])('REQ-27: %s is rejected naming the field', (bad) => {
    expect(validateTuning({ ...ok, healthyMaxMonths: bad })).toMatchObject({ field: 'Healthy months' });
    expect(validateTuning({ ...ok, knownMinStars: bad })).toMatchObject({ field: 'Known from (stars)' });
  });
});
