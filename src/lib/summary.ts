import { addDays, format, weekStart } from './date';
import { daySummary, getLog, rate } from './stats';
import type { Data } from './types';

export const MOODS = ['Berat', 'Kurang', 'Biasa', 'Baik', 'Hebat'];

/** Ringkasan minggu berjalan (Senin sampai hari ini). Isi catatan tidak disertakan. */
export const weekSummary = (data: Data, today: string) => {
  const from = weekStart(today);
  const days: string[] = [];
  for (let d = from; d <= today; d = addDays(d, 1)) days.push(d);

  const done = days.reduce((n, d) => n + daySummary(data, d).done, 0);
  const bestDay = days.map((d) => ({ d, n: daySummary(data, d).done })).sort((a, b) => b.n - a.n)[0];
  const counts = data.habits
    .filter((h) => h.status === 'active')
    .map((h) => ({ name: h.name, n: days.filter((d) => getLog(data, h.id, d)?.done).length }))
    .sort((a, b) => b.n - a.n);
  const moods = days.map((d) => data.notes?.[d]?.mood ?? 0).filter(Boolean);

  return {
    done,
    rate: rate(data, from, today),
    bestDay: bestDay?.n ? format(bestDay.d, { weekday: 'long' }) : null,
    top: counts[0]?.n ? counts[0].name : null,
    low: counts.length > 1 && counts.at(-1)!.n < counts[0].n ? counts.at(-1)!.name : null,
    mood: moods.length ? MOODS[Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) - 1] : null,
  };
};

export const summaryLines = (s: ReturnType<typeof weekSummary>) =>
  [
    `${s.done} kebiasaan selesai${s.rate === null ? '' : ` (${s.rate}% dari jadwal)`}`,
    s.bestDay && `Hari terbaik: ${s.bestDay}`,
    s.top && `Paling rutin: ${s.top}`,
    s.low && `Perlu perhatian: ${s.low}`,
    s.mood && `Suasana rata-rata: ${s.mood}`,
  ].filter(Boolean) as string[];
