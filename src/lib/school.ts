import { addDays, toKey, weekday } from './date';
import type { Data, SchoolItem } from './types';

export const schoolItems = (data: Data, kind: SchoolItem['kind']): [string, SchoolItem][] =>
  Object.entries(data.school ?? {})
    .filter(([, x]) => x.kind === kind && !x.gone)
    .sort(([, a], [, b]) => (a.due ?? a.time ?? '').localeCompare(b.due ?? b.time ?? ''));

const at = (date: string, time: string) => new Date(`${date}T${time}:00`);
const HOUR = 3_600_000;

export const LEAD = 60;
/** Jam berangkat: jam mulai dikurangi lama persiapan dan perjalanan. */
export const departure = (x: Pick<SchoolItem, 'time' | 'lead'>) => {
  const [h, m] = (x.time ?? '00:00').split(':').map(Number);
  const total = (h * 60 + m - (x.lead ?? LEAD) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export interface Alert { key: string; title: string; body: string; at: Date }

/** Semua pengingat sekolah dalam `days` hari ke depan, urut waktu. */
export const schoolAlerts = (data: Data, from: Date, days = 7): Alert[] => {
  const today = toKey(from);
  const end = from.getTime() + days * 24 * HOUR;
  const list: Alert[] = [];
  const add = (key: string, when: number, title: string, body: string) => {
    if (when >= from.getTime() && when <= end) list.push({ key: `${key}|${when}`, title, body, at: new Date(when) });
  };
  // Satu hari lebih jauh: pengingat bisa jatuh pada malam sebelumnya.
  for (let i = 0; i <= days + 1; i++) {
    const date = addDays(today, i);
    for (const [id, x] of Object.entries(data.school ?? {})) {
      if (x.gone || !x.time || !x.days?.includes(weekday(date))) continue;
      const start = at(date, x.time).getTime();
      if (x.kind === 'class') {
        // Semua pengingat jatuh sebelum kelas mulai: siap-siap dulu, lalu berangkat.
        const go = start - (x.lead ?? LEAD) * 60_000;
        for (const h of [3, 2, 1]) if (start - h * HOUR < go) add(id, start - h * HOUR, x.title, `${h} jam lagi mulai. Siap-siap, berangkat jam ${departure(x)}.`);
        add(id, go, x.title, `Berangkat sekarang. Mulai jam ${x.time}.`);
      }
      if (x.kind === 'study') {
        add(id, start - HOUR, x.title, `1 jam lagi belajar (jam ${x.time}).`);
        add(id, start, x.title, `Waktu belajar dimulai sampai ${x.end}.`);
      }
    }
  }
  for (const [id, x] of Object.entries(data.school ?? {})) {
    if (x.kind !== 'due' || x.gone || x.done || !x.due) continue;
    const due = new Date(x.due).getTime();
    add(id, due - 24 * HOUR, x.title, 'Tenggat besok.');
    add(id, due - 3 * HOUR, x.title, 'Tenggat 3 jam lagi.');
  }
  return list.sort((a, b) => a.at.getTime() - b.at.getTime());
};

/** Sesi belajar yang sedang berjalan menurut jadwal; rentang boleh melewati tengah malam. */
export const activeStudy = (data: Data, now: Date): SchoolItem | undefined => {
  const today = toKey(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return schoolItems(data, 'study').map(([, x]) => x).find((x) => {
    const { time = '', end = '', days = [] } = x;
    if (time < end) return days.includes(weekday(today)) && clock >= time && clock < end;
    return (days.includes(weekday(today)) && clock >= time) || (days.includes(weekday(addDays(today, -1))) && clock < end);
  });
};
