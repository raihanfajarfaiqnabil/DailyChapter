import { addDays, fromKey, toKey, weekday } from './date';
import { getLog, isDue } from './stats';
import { timesOf } from './times';
import type { Data } from './types';

export interface Planned {
  id: number;
  habitId: string;
  title: string;
  at: Date;
}

/**
 * Daftar pengingat mendatang untuk dijadwalkan di ponsel. Disusun ulang tiap data berubah,
 * sehingga yang sudah selesai tidak diingatkan lagi.
 */
export const plan = (data: Data, now: Date, days = 30, limit = 200): Planned[] => {
  const list: Planned[] = [];
  const today = toKey(now);
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    for (const h of data.habits) {
      if (!h.reminder || h.status !== 'active' || date < h.startDate) continue;
      if (h.schedule.type === 'days' && !h.schedule.days.includes(weekday(date))) continue;
      const log = getLog(data, h.id, date);
      if (log?.done || log?.slip || (i === 0 && !isDue(data, h, date))) continue;
      for (const time of timesOf(h)) {
        const at = fromKey(date);
        const [hour, minute] = time.split(':').map(Number);
        at.setHours(hour, minute, 0, 0);
        if (at > now) list.push({ id: 0, habitId: h.id, title: h.name, at });
      }
    }
  }
  return list.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit).map((n, i) => ({ ...n, id: i + 1 }));
};
