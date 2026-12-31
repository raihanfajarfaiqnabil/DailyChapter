import { describe, expect, it } from 'vitest';
import { detectNights, duration, manualNight, mergeNights } from './sleep';

const t = (s: string) => new Date(s).getTime();

describe('deteksi tidur', () => {
  it('mengambil jeda terpanjang dan mengabaikan layar menyala sebentar', () => {
    const events = [
      { t: t('2026-12-31T22:00:00'), on: false }, { t: t('2027-01-01T02:00:00'), on: true },
      { t: t('2027-01-01T02:01:00'), on: false }, { t: t('2027-01-01T05:00:00'), on: true },
      { t: t('2027-01-01T09:00:00'), on: false }, { t: t('2027-01-01T10:00:00'), on: true },
    ];
    const n = detectNights(events, '2027-01-01')['2027-01-01'];
    expect(duration(n.end - n.start)).toBe('7 j 0 m');
  });
  it('koreksi manual tidak ditimpa', () => {
    const manual = manualNight('2027-01-01', '23:00', '05:30');
    expect(duration(manual.end - manual.start)).toBe('6 j 30 m');
    expect(mergeNights({ a: manual }, { a: { start: 0, end: 1 } }).a).toBe(manual);
  });
});
