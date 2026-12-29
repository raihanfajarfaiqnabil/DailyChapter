import { describe, expect, it } from 'vitest';
import { mergeData } from './merge';
import { weekSummary } from './summary';
import type { Habit } from './types';

const habit = (name: string): Habit => ({ id: name, name, description: '', category: '', icon: 'leaf', kind: 'build', schedule: { type: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, target: 1, unit: '', startDate: '2026-12-01', status: 'active', pauses: [] });

const base = () => ({ version: 1 as const, name: '', theme: 'system' as const, createdAt: '2026-12-01', habits: [] as Habit[], logs: {} });

describe('ringkasan dan catatan', () => {
  it('menghitung minggu berjalan', () => {
    const a = habit('Baca');
    const b = habit('Lari');
    const data = { ...base(), habits: [a, b], logs: { [`${a.id}|2026-12-28`]: { count: 1, done: true } }, notes: { '2026-12-28': { mood: 4, text: '' } } };
    expect(weekSummary(data, '2026-12-29')).toMatchObject({ done: 1, rate: 25, bestDay: 'Senin', top: 'Baca', low: 'Lari', mood: 'Baik' });
  });
  it('catatan terbaru menang dan hilang setelah dikosongkan', () => {
    const local = { ...base(), notes: { d1: { text: 'lama', updatedAt: 1 }, d2: { text: 'x', updatedAt: 1 } } };
    const remote = { ...base(), notes: { d1: { text: 'baru', updatedAt: 2 } } };
    expect(mergeData(local, remote).notes).toMatchObject({ d1: { text: 'baru' }, d2: { text: 'x' } });
    expect(mergeData(local, { ...base(), resetAt: 5 }).notes).toEqual({});
  });
});
