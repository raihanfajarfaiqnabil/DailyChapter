import { CapacitorCalendar } from '@ebarooni/capacitor-calendar';
import { useSyncExternalStore } from 'react';
import { addDays, toKey, weekday } from './date';
import { isNative } from './native';
import { getData, subscribe } from './store';
import { timesOf } from './times';
import type { Habit } from './types';

const FLAG = 'dailychapter:calendar';
/** Kunci `${habitId}|${jam}` ke acara kalender yang sudah dibuat di perangkat ini. */
const MAP = 'dailychapter:calendar-events';
const MINUTES = 15;

export interface Entry {
  key: string;
  title: string;
  start: Date;
  /** 0 = Minggu; kosong berarti setiap hari. */
  days: number[];
  sign: string;
}

/** Satu acara berulang untuk tiap jam pengingat dari kebiasaan aktif. */
export const entries = (habits: Habit[], today: string): Entry[] =>
  habits.filter((h) => h.status === 'active').flatMap((h) => {
    const days = h.schedule.type === 'days' && h.schedule.days.length < 7 ? [...h.schedule.days].sort() : [];
    return timesOf(h).map((time) => {
      // Acara pertama harus jatuh di hari yang dijadwalkan.
      let date = today > h.startDate ? today : h.startDate;
      for (let i = 0; days.length && i < 7 && !days.includes(weekday(date)); i++) date = addDays(date, 1);
      return { key: `${h.id}|${time}`, title: h.name, start: new Date(`${date}T${time}:00`), days, sign: `${h.name}|${time}|${days.join('')}` };
    });
  });

const stampUtc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const rrule = (e: Entry) => (e.days.length ? `RRULE:FREQ=WEEKLY;BYDAY=${e.days.map((d) => BYDAY[d]).join(',')}` : 'RRULE:FREQ=DAILY');
const endOf = (e: Entry) => new Date(e.start.getTime() + MINUTES * 60_000);

/** Tautan yang membuka Google Calendar dengan acara sudah terisi. */
export const googleLink = (e: Entry) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: e.title, details: 'Dari DailyChapter',
    dates: `${stampUtc(e.start)}/${stampUtc(endOf(e))}`, recur: rrule(e),
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })}`;

let status = { on: localStorage.getItem(FLAG) === '1', message: '' };
const listeners = new Set<() => void>();
const patch = (p: Partial<typeof status>) => {
  status = { ...status, ...p };
  listeners.forEach((l) => l());
};
export const useCalendar = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => status);

const readMap = (): Record<string, { id: string; sign: string }> => {
  try {
    return JSON.parse(localStorage.getItem(MAP) ?? '{}');
  } catch {
    return {};
  }
};

/** Kalender akun Google bila ada, agar ikut muncul di Google Calendar. */
const pickCalendar = async () => {
  const { result } = await CapacitorCalendar.listCalendars();
  const writable = result.filter((c) => c.allowsContentModifications !== false && /@/.test(c.accountName ?? ''));
  const google = writable.find((c) => c.accountName === c.title || c.accountName === c.internalTitle) ?? writable[0];
  if (google) return google.id;
  return (await CapacitorCalendar.getDefaultCalendar()).result?.id;
};

let queue = Promise.resolve();
/** Samakan acara di kalender dengan kebiasaan: tambah, perbarui, hapus. */
export const syncCalendar = () => {
  queue = queue.then(async () => {
    if (!isNative || localStorage.getItem(FLAG) !== '1') return;
    const map = readMap();
    const wanted = entries(getData().habits, toKey(new Date()));
    const stale = Object.keys(map).filter((k) => wanted.find((e) => e.key === k)?.sign !== map[k].sign);
    const missing = wanted.filter((e) => !map[e.key] || stale.includes(e.key));
    if (!stale.length && !missing.length) return;
    try {
      for (const key of stale) {
        await CapacitorCalendar.deleteEvent({ id: map[key].id }).catch(() => {});
        delete map[key];
      }
      const calendarId = await pickCalendar();
      for (const e of missing) {
        const { id } = await CapacitorCalendar.createEvent({
          title: e.title, calendarId, description: 'Dari DailyChapter',
          startDate: e.start.getTime(), endDate: endOf(e).getTime(),
          // Plugin memakai 1 = Senin sampai 7 = Minggu.
          recurrence: e.days.length ? { frequency: 'weekly', byWeekDay: e.days.map((d) => d || 7) } : { frequency: 'daily' },
        });
        if (!id) throw new Error("kalender");
        map[e.key] = { id, sign: e.sign };
        localStorage.setItem(MAP, JSON.stringify(map));
      }
      patch({ message: `${Object.keys(map).length} jadwal ada di kalender.` });
    } catch {
      patch({ message: 'Sebagian jadwal belum masuk kalender. Periksa izin Kalender di pengaturan HP.' });
    } finally {
      localStorage.setItem(MAP, JSON.stringify(map));
    }
  });
  return queue;
};

export const enableCalendar = async () => {
  try {
    const { result } = await CapacitorCalendar.requestFullCalendarAccess();
    if (result !== 'granted') return patch({ message: 'Izin Kalender belum diberikan.' });
  } catch {
    return patch({ message: 'Kalender belum bisa diakses di perangkat ini.' });
  }
  localStorage.setItem(FLAG, '1');
  patch({ on: true, message: '' });
  await syncCalendar();
};

/** Mematikan sinkron sekaligus membersihkan acara buatan aplikasi. */
export const disableCalendar = async () => {
  localStorage.removeItem(FLAG);
  patch({ on: false, message: '' });
  await queue;
  for (const { id } of Object.values(readMap())) await CapacitorCalendar.deleteEvent({ id }).catch(() => {});
  localStorage.removeItem(MAP);
};

/** Ikuti perubahan kebiasaan selama aplikasi terbuka. */
export const startCalendarSync = () => {
  if (!isNative) return () => {};
  let timer = setTimeout(syncCalendar, 2000);
  const off = subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(syncCalendar, 2000);
  });
  return () => {
    clearTimeout(timer);
    off();
  };
};
