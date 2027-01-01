import { describe, expect, it } from 'vitest';
import { check, cleanDays } from './pmo';

const base = { start: '2027-01-01', best: 0, slips: 0 };

describe('jawaban harian', () => {
  it('belum berhenti: dihitung dari hari yang dijawab bersih', () => {
    let p = check({ ...base, mode: 'belum' }, '2027-01-01', true);
    p = check(p, '2027-01-02', true);
    expect(cleanDays(p, '2027-01-03')).toBe(2);
    expect(cleanDays(p, '2027-01-04')).toBe(0);
    expect(p.best).toBe(2);
    p = check(p, '2027-01-03', false);
    expect(cleanDays(p, '2027-01-03')).toBe(0);
    expect(p.slips).toBe(1);
  });
  it('sudah berhenti: "melakukan" mengulang, dan tidak dihitung dua kali', () => {
    const p = check(check(base, '2027-01-11', false), '2027-01-11', false);
    expect(p.start).toBe('2027-01-11');
    expect(p.best).toBe(10);
    expect(p.slips).toBe(1);
  });
});
