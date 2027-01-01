import { addDays, daysBetween } from './date';
import { getData, saveStop, update } from './store';
import type { Stop } from './types';

export const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];

type Log = Record<string, 0 | 1>;

/** Hari bersih berturut-turut dari jawaban harian; hari ini yang belum dijawab tidak memutus. */
export const heldStreak = (log: Log, today: string) => {
  const day = (key: string) => addDays(key, -1);
  let key = log[today] === undefined ? day(today) : today;
  let n = 0;
  for (; log[key] === 1; key = day(key)) n++;
  return n;
};

export const cleanDays = (p: { start: string; mode?: string; log?: Log }, today: string) =>
  p.mode === 'belum' ? heldStreak(p.log ?? {}, today) : Math.max(0, daysBetween(p.start, today), p.log?.[today] === 1 ? 1 : 0);

/** Catat jawaban hari ini. Menjawab "melakukan" memulai hitungan dari nol. */
export const check = <T extends { start: string; best: number; slips: number; mode?: string; log?: Log }>(p: T, today: string, clean: boolean): T => {
  if (p.log?.[today] === (clean ? 1 : 0)) return p;
  const log: Log = { ...p.log, [today]: clean ? 1 : 0 };
  if (!clean) return { ...slip(p, today), log, mode: p.mode === 'tidak' ? undefined : p.mode };
  return { ...p, log, best: Math.max(p.best, cleanDays({ ...p, log }, today)) };
};
export const slip = <T extends { start: string; best: number; slips: number }>(p: T, today: string): T =>
  ({ ...p, start: today, slips: p.slips + 1, best: Math.max(p.best, cleanDays(p, today)) });

/** Versi lama menyimpan catatan ini terpisah di perangkat; pindahkan sekali ke data utama. */
export const migratePrivate = () => {
  try {
    for (const [old, key] of [['dailychapter:pmo', 'pmo'], ['dailychapter:rokok', 'rokok'], ['dailychapter:judol', 'judol']] as const) {
      const raw = localStorage.getItem(old);
      if (!raw) continue;
      const value = JSON.parse(raw) as Stop;
      if (value?.start && !getData().stops?.[key]) saveStop(key, value);
      localStorage.removeItem(old);
    }
    const nights = localStorage.getItem('dailychapter:tidur');
    if (nights) {
      const at = Date.now();
      const old = Object.fromEntries(Object.entries(JSON.parse(nights) as NonNullable<ReturnType<typeof getData>['sleep']>).map(([k, n]) => [k, { ...n, at }]));
      update((d) => ({ ...d, sleep: { ...old, ...d.sleep } }));
      localStorage.removeItem('dailychapter:tidur');
    }
    localStorage.removeItem('dailychapter:kunci');
  } catch { /* data lama rusak: biarkan */ }
};
