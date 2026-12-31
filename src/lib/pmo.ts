import { daysBetween } from './date';
import { getData, saveStop, update } from './store';
import type { Stop } from './types';

export const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];

export const cleanDays = (p: { start: string }, today: string) => Math.max(0, daysBetween(p.start, today));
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
