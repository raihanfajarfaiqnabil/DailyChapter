import { registerPlugin } from '@capacitor/core';
import { addDays } from './date';
import { getData, update } from './store';

export interface Screen { t: number; on: boolean }
export interface Night { start: number; end: number; manual?: boolean }
export type Nights = Record<string, Night>; // kunci = tanggal bangun

export const Sleep = registerPlugin<{
  events(): Promise<{ supported: boolean; granted: boolean; events: Screen[] }>;
  openSettings(): Promise<void>;
}>('Sleep');

const at = (date: string, time: string) => new Date(`${date}T${time}:00`).getTime();
const HOUR = 3_600_000;

/** Perkiraan tidur: jeda layar mati terpanjang antara jam 18.00 dan 15.00 esoknya. */
export const detectNights = (events: Screen[], today: string): Nights => {
  const off: Night[] = [];
  let since = 0;
  for (const e of [...events].sort((a, b) => a.t - b.t)) {
    if (!e.on) since ||= e.t;
    else if (since) {
      const last = off[off.length - 1];
      // Layar menyala kurang dari 5 menit (cek jam, notifikasi) tidak memutus tidur.
      if (last && since - last.end < 5 * 60_000) last.end = e.t;
      else off.push({ start: since, end: e.t });
      since = 0;
    }
  }
  const nights: Nights = {};
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, -i);
    const from = at(addDays(date, -1), '18:00');
    const to = at(date, '15:00');
    const best = off
      .filter((n) => n.start >= from && n.end <= to && n.end - n.start >= 3 * HOUR && n.end - n.start <= 15 * HOUR)
      .sort((a, b) => b.end - b.start - (a.end - a.start))[0];
    if (best) nights[date] = best;
  }
  return nights;
};

/** Catatan manual: jam tidur yang lebih besar dari jam bangun berarti malam sebelumnya. */
export const manualNight = (date: string, bed: string, wake: string): Night => ({
  start: at(bed > wake ? addDays(date, -1) : date, bed), end: at(date, wake), manual: true,
});

/** Koreksi manual tidak pernah ditimpa deteksi. */
export const mergeNights = (saved: Nights, found: Nights): Nights => {
  const out = { ...saved };
  for (const [date, night] of Object.entries(found)) if (!out[date]?.manual) out[date] = night;
  return out;
};

export const duration = (ms: number) => `${Math.floor(ms / HOUR)} j ${Math.round((ms % HOUR) / 60_000)} m`;

export const loadNights = (): Nights => getData().sleep ?? {};
export const saveNights = (nights: Nights) =>
  update((d) => {
    // Cap waktu hanya diperbarui pada malam yang berubah, agar koreksi di HP lain tidak tertimpa.
    const sleep = { ...d.sleep };
    let changed = false;
    for (const [date, n] of Object.entries(nights)) {
      const old = sleep[date];
      if (old && old.start === n.start && old.end === n.end && !!old.manual === !!n.manual) continue;
      sleep[date] = { start: n.start, end: n.end, ...(n.manual && { manual: true }), at: Math.max(Date.now(), (old?.at ?? 0) + 1) };
      changed = true;
    }
    return changed ? { ...d, sleep } : d;
  });
