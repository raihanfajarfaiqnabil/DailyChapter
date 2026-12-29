import { describe, expect, it, vi } from 'vitest';
import type { Data, Habit } from './types';

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('window', { addEventListener: () => {} });
const { dueReminders } = await import('./reminders');
const { interval, countdown } = await import('./times');

const habit: Habit = {
  id: 'a', name: 'Baca', description: '', category: '', icon: 'book', kind: 'build',
  schedule: { type: 'days', days: [2] }, target: 1, unit: '', startDate: '2026-01-01', status: 'active', pauses: [], reminder: '07:00',
};
const data = (logs: Data['logs'] = {}): Data => ({ version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [habit], logs });
const at = (day: number, h: number, m: number) => new Date(2026, 11, day, h, m); // 29 Des 2026 = Selasa

describe('dueReminders', () => {
  it('muncul tepat waktu di hari terjadwal', () => expect(dueReminders(data(), at(29, 7, 0))).toHaveLength(1));
  it('tidak sebelum waktunya, terlalu telat, atau di hari lain', () => {
    for (const t of [at(29, 6, 59), at(29, 7, 10), at(30, 7, 0)]) expect(dueReminders(data(), t)).toHaveLength(0);
  });
  it('tidak muncul bila sudah selesai', () =>
    expect(dueReminders(data({ 'a|2026-12-29': { count: 1, done: true } }), at(29, 7, 5))).toHaveLength(0));
  it('mendukung beberapa jam per hari', () => {
    const many = { ...data(), habits: [{ ...habit, extraTimes: ['12:30'] }] };
    expect(dueReminders(many, at(29, 12, 31))[0].time).toBe('12:30');
  });
});

describe('jam berulang dan hitung mundur', () => {
  it('membuat daftar jam dari interval', () => expect(interval('08:00', '14:00', 180)).toEqual(['08:00', '11:00', '14:00']));
  it('menulis sisa waktu', () => expect(countdown(at(29, 6, 45), at(29, 9, 0))).toBe('2 jam 15 menit lagi'));
});
