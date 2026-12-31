import type { Data } from './types';

export const PRAYERS = [
  { id: 'subuh', name: 'Subuh' }, { id: 'dzuhur', name: 'Dzuhur' }, { id: 'ashar', name: 'Ashar' },
  { id: 'maghrib', name: 'Maghrib' }, { id: 'isya', name: 'Isya' },
];
export const COUNTERS = [
  { id: 'istighfar', name: 'Istighfar', say: 'Astaghfirullah', goal: 100, points: 5 },
  { id: 'sholawat', name: 'Sholawat', say: 'Allahumma sholli ‘ala Muhammad', goal: 100, points: 5 },
  { id: 'dzikir', name: 'Dzikir', say: 'Subhanallah, Alhamdulillah, Allahu Akbar', goal: 99, points: 5 },
];
export const EXTRAS = [
  { id: 'tilawah', name: 'Tilawah Al-Qur’an', points: 5 }, { id: 'dhuha', name: 'Sholat Dhuha', points: 3 },
  { id: 'tahajud', name: 'Sholat Tahajud', points: 5 }, { id: 'puasa', name: 'Puasa sunnah', points: 5 },
  { id: 'sedekah', name: 'Sedekah', points: 3 },
];

const RULES: Record<string, { goal: number; points: number }> = Object.fromEntries([
  ...PRAYERS.map((p) => [p.id, { goal: 1, points: 5 }]),
  ...COUNTERS.map((c) => [c.id, c]),
  ...EXTRAS.map((e) => [e.id, { goal: 1, points: e.points }]),
]);

/** Poin ibadah, dibatasi sekali per amalan per hari. */
export const ibadahPoints = (data: Data, from = '', to = '9999') =>
  Object.entries(data.ibadah ?? {}).reduce((total, [key, x]) => {
    const [date, id] = key.split('|');
    const rule = RULES[id];
    return total + (rule && date >= from && date <= to && x.n >= rule.goal ? rule.points : 0);
  }, 0);

/** Tanggal dengan sholat 5 waktu lengkap. */
export const fullDays = (data: Data) => {
  const count: Record<string, number> = {};
  for (const [key, x] of Object.entries(data.ibadah ?? {})) {
    const [date, id] = key.split('|');
    if (x.n && PRAYERS.some((p) => p.id === id)) count[date] = (count[date] ?? 0) + 1;
  }
  return Object.keys(count).filter((d) => count[d] === PRAYERS.length).sort();
};
