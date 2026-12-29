import type { Habit } from './types';

export const timesOf = (h: Habit): string[] =>
  h.reminder ? [...new Set([h.reminder, ...(h.extraTimes ?? [])])].sort() : [];

export const withTimes = (times: string[]) => {
  const [reminder, ...extraTimes] = [...new Set(times.filter(Boolean))].sort();
  return { reminder, extraTimes: extraTimes.length ? extraTimes : undefined };
};

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Jam berulang dari `from` sampai `to`, tiap `every` menit. */
export const interval = (from: string, to: string, every: number) => {
  const list: string[] = [];
  for (let m = toMinutes(from); every > 0 && m <= toMinutes(to) && list.length < 24; m += every) list.push(toTime(m));
  return list;
};

export const countdown = (from: Date, to: Date) => {
  const minutes = Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 60_000));
  const h = Math.floor(minutes / 60);
  return minutes === 0 ? 'sekarang' : `${h ? `${h} jam ` : ''}${minutes % 60 ? `${minutes % 60} menit ` : ''}lagi`;
};
