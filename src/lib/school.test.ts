import { describe, expect, it } from 'vitest';
import { activeStudy, schoolAlerts } from './school';
import type { Data, SchoolItem } from './types';

const data = (school: Record<string, SchoolItem>): Data => ({ version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [], logs: {}, school });
// 4 Januari 2027 = Senin.

describe('kuliah dan sekolah', () => {
  it('mengingatkan 3, 2, 1 jam sebelum berangkat', () => {
    const d = data({ a: { kind: 'class', title: 'Kalkulus', days: [1], time: '10:00', at: 1 } });
    const list = schoolAlerts(d, new Date('2027-01-04T06:00:00'), 1);
    expect(list.map((x) => x.at.getHours())).toEqual([7, 8, 9, 10]);
  });
  it('mengingatkan tenggat dan berhenti bila selesai', () => {
    const due: SchoolItem = { kind: 'due', title: 'Laporan', due: '2027-01-05T12:00', at: 1 };
    expect(schoolAlerts(data({ a: due }), new Date('2027-01-04T06:00:00'))).toHaveLength(2);
    expect(schoolAlerts(data({ a: { ...due, done: true } }), new Date('2027-01-04T06:00:00'))).toHaveLength(0);
  });
  it('sesi belajar boleh melewati tengah malam', () => {
    const d = data({ a: { kind: 'study', title: 'Belajar', days: [1], time: '23:00', end: '01:00', at: 1 } });
    expect(activeStudy(d, new Date('2027-01-05T00:30:00'))?.title).toBe('Belajar');
    expect(activeStudy(d, new Date('2027-01-05T02:00:00'))).toBeUndefined();
  });
});
