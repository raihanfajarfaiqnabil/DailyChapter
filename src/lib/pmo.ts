import { daysBetween } from './date';
import { SLEEP_KEY } from './sleep';

/** Sengaja di luar data yang disinkronkan: hanya ada di perangkat ini. */
const KEY = 'dailychapter:pmo';
const SMOKE = 'dailychapter:rokok';
const GAMBLE = 'dailychapter:judol';
export interface Gamble extends Pmo { cost: number; done: number[] }
export const loadGamble = (): Gamble | null => {
  try {
    return JSON.parse(localStorage.getItem(GAMBLE) ?? 'null');
  } catch {
    return null;
  }
};
export const saveGamble = (g: Gamble) => {
  try {
    localStorage.setItem(GAMBLE, JSON.stringify(g));
  } catch { /* penyimpanan tidak tersedia */ }
};
/** Kebiasaan lama per hari, untuk menghitung yang berhasil dihindari. */
export interface Smoke extends Pmo { sticks: number; cost: number }
export const loadSmoke = (): Smoke | null => {
  try {
    return JSON.parse(localStorage.getItem(SMOKE) ?? 'null');
  } catch {
    return null;
  }
};
export const saveSmoke = (s: Smoke) => {
  try {
    localStorage.setItem(SMOKE, JSON.stringify(s));
  } catch { /* penyimpanan tidak tersedia */ }
};
export interface Pmo { start: string; best: number; slips: number; reason: string }
export const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];

export const cleanDays = (p: Pmo, today: string) => Math.max(0, daysBetween(p.start, today));
export const slip = <T extends Pmo>(p: T, today: string): T => ({ ...p, start: today, slips: p.slips + 1, best: Math.max(p.best, cleanDays(p, today)) });

export const loadPmo = (): Pmo | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
};
export const savePmo = (p: Pmo) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch { /* penyimpanan tidak tersedia */ }
};
export const clearPmo = () => {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(SMOKE);
    localStorage.removeItem(GAMBLE);
    localStorage.removeItem(SLEEP_KEY);
    // Tanpa kunci, cadangan lama tidak dipulihkan diam-diam.
    localStorage.removeItem('dailychapter:kunci');
  } catch { /* penyimpanan tidak tersedia */ }
};
