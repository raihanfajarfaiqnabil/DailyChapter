import { useEffect, useSyncExternalStore } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { toast } from '../components/Toaster';
import { toKey } from './date';
import { isNative } from './native';
import { getLog } from './stats';
import { getData, setLog } from './store';

/** Timer disimpan sebagai waktu selesai, jadi tetap jalan saat pindah halaman atau aplikasi ditutup. */
export interface Focus { end: number; minutes: number; habitId?: string }

const KEY = 'dailychapter:focus';
const NOTICE = 250_000; // di luar rentang id pengingat, agar tidak ikut dibatalkan
const listeners = new Set<() => void>();
const read = (): Focus | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
};
let state = read();
const set = (next: Focus | null) => {
  state = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
};

export const startFocus = async (minutes: number, habitId?: string) => {
  const end = Date.now() + minutes * 60_000;
  set({ end, minutes, habitId });
  if (!isNative) return;
  try {
    await LocalNotifications.schedule({
      notifications: [{ id: NOTICE, title: 'Timer selesai', body: `${minutes} menit fokus sudah lengkap.`, channelId: 'alarm', schedule: { at: new Date(end), allowWhileIdle: true } }],
    });
  } catch { /* tanpa izin notifikasi, timer tetap berjalan */ }
};

export const stopFocus = () => {
  set(null);
  if (isNative) void LocalNotifications.cancel({ notifications: [{ id: NOTICE }] }).catch(() => {});
};

const finish = () => {
  const focus = state;
  if (!focus || Date.now() < focus.end) return;
  set(null);
  const habit = getData().habits.find((h) => h.id === focus.habitId);
  if (!habit) return toast('Timer selesai.');
  const date = toKey(new Date(focus.end));
  const log = getLog(getData(), habit.id, date);
  if (!log?.done) {
    const count = (log?.count ?? 0) + 1;
    setLog(habit.id, date, { count, done: count >= habit.target });
  }
  toast(`Timer selesai. ${habit.name} dicatat.`);
};

export const useFocus = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => state);

export const useFocusWatcher = () =>
  useEffect(() => {
    finish();
    const id = setInterval(finish, 1000);
    return () => clearInterval(id);
  }, []);
