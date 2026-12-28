import { describe, expect, it } from 'vitest';
import { addDays, weekStart } from './date';
import { daySummary, isDue, levelInfo, logKey, rate, streak, totalXp } from './stats';
import type { Data, Habit, Log, Schedule } from './types';

const everyDay: Schedule = { type: 'days', days: [0, 1, 2, 3, 4, 5, 6] };
const habit = (over: Partial<Habit> = {}): Habit => ({
  id: 'a', name: 'Baca', description: '', category: '', icon: 'book', kind: 'build',
  schedule: everyDay, target: 1, unit: '', startDate: '2026-03-02', status: 'active', pauses: [], ...over,
});
const data = (h: Habit, dates: string[], extra: Record<string, Log> = {}): Data => ({
  version: 1, name: '', theme: 'system', createdAt: h.startDate, habits: [h],
  logs: { ...Object.fromEntries(dates.map((d) => [logKey(h.id, d), { count: 1, done: true }])), ...extra },
});

describe('streak', () => {
  const h = habit();
  it('satu hari terlewat tidak memutus streak', () => {
    const d = data(h, ['2026-03-02', '2026-03-03', '2026-03-05']);
    expect(streak(d, h, '2026-03-05').current).toBe(3);
  });
  it('dua hari terlewat memutus streak, rekor tetap tersimpan', () => {
    const d = data(h, ['2026-03-02', '2026-03-03', '2026-03-06']);
    expect(streak(d, h, '2026-03-06')).toMatchObject({ current: 1, best: 2 });
  });
  it('hari ini yang belum dicentang tidak dianggap terlewat', () => {
    const d = data(h, ['2026-03-02']);
    expect(streak(d, h, '2026-03-04').current).toBe(1);
  });
  it('jeda arsip tidak dihitung terlewat', () => {
    const p = habit({ pauses: [{ from: '2026-03-03', to: '2026-03-10' }] });
    expect(streak(data(p, ['2026-03-02', '2026-03-10']), p, '2026-03-10').current).toBe(2);
  });
  it('mingguan dihitung per minggu', () => {
    const w = habit({ schedule: { type: 'weekly', times: 2 } });
    const d = data(w, ['2026-03-02', '2026-03-04', '2026-03-09', '2026-03-15']);
    expect(streak(d, w, '2026-03-17')).toMatchObject({ current: 2, unit: 'minggu' });
  });
});

describe('jadwal, ringkasan, dan XP', () => {
  it('minggu dimulai Senin', () => {
    expect(weekStart('2026-03-08')).toBe('2026-03-02');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });
  it('kuota mingguan terpenuhi: tidak lagi muncul', () => {
    const w = habit({ schedule: { type: 'weekly', times: 1 } });
    const d = data(w, ['2026-03-02']);
    expect(isDue(d, w, '2026-03-02')).toBe(true);
    expect(isDue(d, w, '2026-03-03')).toBe(false);
  });
  it('slip tidak memberi XP dan tidak mengurangi XP', () => {
    const h = habit({ kind: 'reduce' });
    const d = data(h, ['2026-03-02'], { [logKey('a', '2026-03-03')]: { count: 0, done: false, slip: true } });
    expect(totalXp(d)).toBe(10);
    expect(daySummary(d, '2026-03-03')).toEqual({ done: 0, total: 1 });
    expect(rate(d, '2026-03-02', '2026-03-03')).toBe(50);
  });
  it('rentang sebelum ada kebiasaan bernilai null', () => {
    expect(rate(data(habit(), []), '2026-01-01', '2026-01-07')).toBeNull();
  });
  it('level naik di 100 dan 300 XP', () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(300).level).toBe(3);
  });
});
