import { describe, expect, it } from 'vitest';
import { validateTuning } from './validate';

const ok = { healthyMaxDays: 89, agingMaxDays: 270, starUppers: [99, 999, 9999, 49999] };

describe('validateTuning', () => {
  it('valid values are cleaned, stars stored as upper + 1', () => {
    expect(validateTuning({ healthyMaxDays: '89', agingMaxDays: '270', starUppers: ['99', '999', '9999', '49999'] })).toEqual({
      health: { healthyMaxDays: 89, agingMaxDays: 270 },
      popularity: { thresholds: [100, 1000, 10000, 50000] },
    });
  });
  it('aging upper not above its lower limit names Aging', () => {
    expect(validateTuning({ ...ok, healthyMaxDays: 60, agingMaxDays: 50 })).toMatchObject({ field: 'Aging upper limit' });
    expect(validateTuning({ ...ok, healthyMaxDays: 60, agingMaxDays: 61 })).toMatchObject({ field: 'Aging upper limit' });
  });
  it('star order is enforced', () => {
    expect(validateTuning({ ...ok, starUppers: [99, 50, 9999, 49999] })).toMatchObject({ field: '★★ upper limit' });
    expect(validateTuning({ ...ok, starUppers: [99, 999, 9999, 9999] })).toMatchObject({ field: '★★★★ upper limit' });
  });
  it.each([0, -1, '', 1.5, '2.5', 'abc', null])('%s is rejected naming the field', (bad) => {
    expect(validateTuning({ ...ok, healthyMaxDays: bad })).toMatchObject({ field: 'Healthy upper limit' });
    expect(validateTuning({ ...ok, starUppers: [bad, 999, 9999, 49999] })).toMatchObject({ field: '★ upper limit' });
  });
});
