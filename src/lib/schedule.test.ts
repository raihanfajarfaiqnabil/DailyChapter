import { describe, expect, it } from 'vitest';
import { plan } from './schedule';
import type { Data, Habit } from './types';

const habit: Habit = {
  id: 'a', name: 'Baca', description: '', category: '', icon: 'book', kind: 'build',
  schedule: { type: 'days', days: [2] }, target: 1, unit: '', startDate: '2026-01-01', status: 'active', pauses: [], reminder: '07:00',
};
const data = (logs: Data['logs'] = {}): Data => ({ version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [habit], logs });
const tuesday6am = new Date(2026, 11, 29, 6, 0);

describe('plan', () => {
  it('hanya hari terjadwal, mulai dari yang terdekat', () => {
    const list = plan(data(), tuesday6am);
    expect(list).toHaveLength(5);
    expect(list.every((n) => n.at.getDay() === 2 && n.at.getHours() === 7)).toBe(true);
  });
  it('melewati yang sudah selesai dan yang jamnya sudah lewat', () => {
    expect(plan(data({ 'a|2026-12-29': { count: 1, done: true } }), tuesday6am)).toHaveLength(4);
    expect(plan(data(), new Date(2026, 11, 29, 8, 0))).toHaveLength(4);
  });
});
