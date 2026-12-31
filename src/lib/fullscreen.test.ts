import { describe, expect, it } from 'vitest';
import { alarms } from './fullscreen';
import { empty } from './store';

describe('pengingat layar penuh', () => {
  it('menggabungkan kebiasaan dan jadwal sekolah urut waktu', () => {
    const data = {
      ...empty(),
      habits: [{ id: 'h', name: 'Skincare pagi', description: '', category: '', icon: '', kind: 'build' as const, schedule: { type: 'days' as const, days: [0, 1, 2, 3, 4, 5, 6] }, target: 1, unit: '', startDate: '2027-01-01', status: 'active' as const, pauses: [], reminder: '06:00' }],
      school: { s: { kind: 'study' as const, title: 'Belajar', days: [0, 1, 2, 3, 4, 5, 6], time: '05:00', end: '05:30', at: 1 } },
    };
    const list = alarms(data, new Date('2027-01-01T04:00:00'));
    expect(list.slice(0, 2).map((a) => a.title)).toEqual(['Belajar', 'Skincare pagi']);
    expect(list.length).toBeLessThanOrEqual(80);
  });
});
