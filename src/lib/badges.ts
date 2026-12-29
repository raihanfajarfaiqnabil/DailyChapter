import { daySummary, levelInfo, streak, totalXp } from './stats';
import type { Data } from './types';

export interface Badge {
  id: string;
  name: string;
  hint: string;
  value: number;
  goal: number;
}

/** Diturunkan dari catatan, jadi tidak perlu disimpan atau disinkronkan. */
export const badges = (data: Data, today: string): Badge[] => {
  const done = Object.entries(data.logs).filter(([, l]) => l.done);
  const best = Math.max(0, ...data.habits.filter((h) => h.schedule.type === 'days').map((h) => streak(data, h, today).best));
  const perfect = [...new Set(done.map(([k]) => k.split('|')[1]))].filter((d) => {
    const s = daySummary(data, d);
    return s.total >= 2 && s.done === s.total;
  }).length;
  const reduce = new Set(data.habits.filter((h) => h.kind === 'reduce').map((h) => h.id));
  const held = done.filter(([k]) => reduce.has(k.split('|')[0])).length;
  const make = (id: string, name: string, hint: string, value: number, goal: number): Badge =>
    ({ id, name, hint, value: Math.min(value, goal), goal });
  return [
    make('first', 'Halaman pertama', 'Selesaikan satu kebiasaan', done.length, 1),
    make('s3', 'Mulai berirama', 'Beruntun 3 hari', best, 3),
    make('s7', 'Seminggu utuh', 'Beruntun 7 hari', best, 7),
    make('s30', 'Sebulan setia', 'Beruntun 30 hari', best, 30),
    make('p1', 'Bab sempurna', 'Tuntaskan semua jadwal sehari (min. 2)', perfect, 1),
    make('hold', 'Teguh', '7 kali berhasil menahan diri', held, 7),
    make('t50', 'Lima puluh halaman', '50 penyelesaian', done.length, 50),
    make('l5', 'Level 5', 'Capai level 5', levelInfo(totalXp(data)).level, 5),
  ];
};
