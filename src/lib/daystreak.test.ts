import { describe, expect, it } from 'vitest';
import { dayStreak } from './stats';
import type { Data } from './types';

const data = (dates: string[]) => ({ logs: Object.fromEntries(dates.map((d) => [`a|${d}`, { count: 1, done: true }])) }) as unknown as Data;

describe('hari beruntun', () => {
  it('nol tanpa catatan', () => expect(dayStreak(data([]), '2026-12-30')).toBe(0));
  it('hari ini yang belum diisi tidak memutus', () => expect(dayStreak(data(['2026-12-28', '2026-12-29']), '2026-12-30')).toBe(2));
  it('satu hari kosong hanya menahan', () => expect(dayStreak(data(['2026-12-27', '2026-12-29']), '2026-12-30')).toBe(2));
  it('dua hari kosong memutus', () => expect(dayStreak(data(['2026-12-25', '2026-12-26', '2026-12-29']), '2026-12-30')).toBe(1));
});
