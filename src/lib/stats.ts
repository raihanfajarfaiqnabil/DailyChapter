import { addDays, daysBetween, weekStart, weekday } from './date';
import type { Data, Habit, Log } from './types';

export const XP_PER_DONE = 10;

export const logKey = (habitId: string, date: string) => `${habitId}|${date}`;
/** Catatan kosong hanyalah penanda batal centang untuk sinkronisasi. */
export const getLog = (data: Data, habitId: string, date: string): Log | undefined => {
  const log = data.logs[logKey(habitId, date)];
  return log && (log.count > 0 || log.done || log.slip) ? log : undefined;
};
const isDone = (data: Data, h: Habit, date: string) => !!getLog(data, h.id, date)?.done;

export const isActiveOn = (h: Habit, date: string) =>
  date >= h.startDate && !h.pauses.some((p) => date >= p.from && (!p.to || date < p.to));

/** Berapa kali selesai dalam minggu yang memuat `date`, sampai dengan `date`. */
export const weekCount = (data: Data, h: Habit, date: string) => {
  let n = 0;
  for (let d = weekStart(date); d <= date; d = addDays(d, 1)) if (isDone(data, h, d)) n++;
  return n;
};

/** Apakah kebiasaan muncul di daftar hari itu. */
export const isDue = (data: Data, h: Habit, date: string) => {
  if (!isActiveOn(h, date)) return false;
  if (h.schedule.type === 'days') return h.schedule.days.includes(weekday(date));
  // Mingguan: tetap tampil sampai kuota terpenuhi (atau sudah dicentang hari itu).
  return isDone(data, h, date) || weekCount(data, h, date) < h.schedule.times;
};

export interface Streak {
  current: number;
  best: number;
  unit: 'hari' | 'minggu';
}

/**
 * Streak yang pemaaf: satu jadwal terlewat hanya menahan streak,
 * dua berturut-turut baru memutusnya. Terpeleset (slip) dihitung sebagai terlewat.
 * Periode berjalan yang belum selesai tidak pernah dianggap terlewat.
 */
export const streak = (data: Data, h: Habit, today: string): Streak => {
  const results: (boolean | null)[] = []; // null = masih berjalan
  if (h.schedule.type === 'days') {
    for (let d = h.startDate; d <= today; d = addDays(d, 1)) {
      const log = getLog(data, h.id, d);
      const done = !!log?.done;
      if (!done && !(isActiveOn(h, d) && h.schedule.days.includes(weekday(d)))) continue;
      results.push(done ? true : d === today && !log?.slip ? null : false);
    }
  } else {
    const current = weekStart(today);
    for (let w = weekStart(h.startDate); w <= current; w = addDays(w, 7)) {
      let done = 0;
      let active = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(w, i);
        if (isDone(data, h, d)) done++;
        if (isActiveOn(h, d)) active++;
      }
      if (done >= h.schedule.times) results.push(true);
      else if (w === current) results.push(null);
      // Minggu yang tidak penuh (baru mulai / dijeda) tidak dihukum.
      else if (active === 7) results.push(false);
    }
  }

  let run = 0;
  let best = 0;
  let misses = 0;
  for (const r of results) {
    if (r === null) continue;
    if (r) {
      run++;
      misses = 0;
      best = Math.max(best, run);
    } else if (++misses >= 2) run = 0;
  }
  return { current: run, best, unit: h.schedule.type === 'days' ? 'hari' : 'minggu' };
};

/** XP diturunkan dari catatan, jadi batal centang otomatis membatalkan XP. */
export const totalXp = (data: Data) => Object.values(data.logs).filter((l) => l.done).length * XP_PER_DONE;

/** Level n membutuhkan 50·n·(n−1) XP: 0, 100, 300, 600, ... */
export const levelInfo = (xp: number) => {
  const level = Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2);
  const floor = 50 * level * (level - 1);
  return { level, into: xp - floor, need: 100 * level };
};

export interface DaySummary {
  done: number;
  total: number;
}

/**
 * Ringkasan satu hari. Kebiasaan mingguan hanya dihitung di hari ia dikerjakan,
 * sehingga hari libur yang sah tidak menurunkan persentase.
 */
export const daySummary = (data: Data, date: string): DaySummary => {
  let done = 0;
  let total = 0;
  for (const h of data.habits) {
    if (isDone(data, h, date)) {
      done++;
      total++;
    } else if (h.schedule.type === 'days' && isActiveOn(h, date) && h.schedule.days.includes(weekday(date))) total++;
  }
  return { done, total };
};

/** Persentase keberhasilan pada rentang [from, to]; null bila tidak ada jadwal. */
export const rate = (data: Data, from: string, to: string): number | null => {
  let done = 0;
  let total = 0;
  for (let i = 0; i <= daysBetween(from, to); i++) {
    const s = daySummary(data, addDays(from, i));
    done += s.done;
    total += s.total;
  }
  return total ? Math.round((done / total) * 100) : null;
};

/**
 * Hari beruntun untuk seluruh aplikasi: hari dengan minimal satu yang selesai.
 * Sama pemaafnya dengan streak kebiasaan: satu hari kosong hanya menahan.
 */
export const dayStreak = (data: Data, today: string) => {
  const days = new Set(Object.entries(data.logs).filter(([, l]) => l.done).map(([k]) => k.split('|')[1]));
  let run = 0;
  let misses = 0;
  for (let d = today; misses < 2 && days.size; d = addDays(d, -1)) {
    if (days.has(d)) {
      run++;
      misses = 0;
    } else if (d !== today) misses++;
  }
  return run;
};
