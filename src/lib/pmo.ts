import { daysBetween } from './date';

/** Sengaja di luar data yang disinkronkan: hanya ada di perangkat ini. */
const KEY = 'dailychapter:pmo';
export interface Pmo { start: string; best: number; slips: number; reason: string }
export const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];

export const cleanDays = (p: Pmo, today: string) => Math.max(0, daysBetween(p.start, today));
export const slip = (p: Pmo, today: string): Pmo => ({ ...p, start: today, slips: p.slips + 1, best: Math.max(p.best, cleanDays(p, today)) });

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
  } catch { /* penyimpanan tidak tersedia */ }
};
