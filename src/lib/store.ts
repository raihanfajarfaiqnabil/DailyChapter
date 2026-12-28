import { useEffect, useSyncExternalStore } from 'react';
import { toKey } from './date';
import { logKey } from './stats';
import type { Data, Habit, Log, Status } from './types';

const KEY = 'dailychapter:v1';

const empty = (): Data => ({ version: 1, name: '', theme: 'system', createdAt: toKey(new Date()), habits: [], logs: {} });

/** Validasi ringan untuk data tersimpan dan berkas cadangan. */
export const parseData = (raw: string): Data => {
  const d = JSON.parse(raw);
  const ok =
    d?.version === 1 &&
    Array.isArray(d.habits) &&
    d.habits.every(
      (h: Habit) => typeof h?.id === 'string' && typeof h.name === 'string' && h.schedule && Array.isArray(h.pauses),
    ) &&
    d.logs && typeof d.logs === 'object';
  if (!ok) throw new Error('Format tidak dikenali');
  return { ...empty(), ...d };
};

const load = (): Data => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseData(raw) : empty();
  } catch {
    // Jangan menimpa data rusak: simpan salinannya dulu.
    try {
      localStorage.setItem(`${KEY}:rusak`, localStorage.getItem(KEY) ?? '');
    } catch { /* penyimpanan tidak tersedia */ }
    return empty();
  }
};

let state = load();
let saveFailed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const update = (fn: (d: Data) => Data) => {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  emit();
};

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load();
    emit();
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useData = () => useSyncExternalStore(subscribe, () => state);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed);

export const useTheme = (theme: Data['theme']) => {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
};

export const setLog = (habitId: string, date: string, log: Log | null) =>
  update((d) => {
    const logs = { ...d.logs };
    if (log) logs[logKey(habitId, date)] = log;
    else delete logs[logKey(habitId, date)];
    return { ...d, logs };
  });

export const saveHabit = (habit: Habit) =>
  update((d) => ({
    ...d,
    habits: d.habits.some((h) => h.id === habit.id)
      ? d.habits.map((h) => (h.id === habit.id ? habit : h))
      : [...d.habits, habit],
  }));

/** Arsip/selesai tidak menghapus riwayat; hanya membuka jeda. */
export const withStatus = (h: Habit, status: Status, today: string): Habit => {
  if (h.status === status) return h;
  let pauses = h.pauses;
  if (h.status === 'active') pauses = [...pauses, { from: today }];
  else if (status === 'active') pauses = pauses.map((p) => (p.to ? p : { ...p, to: today }));
  return { ...h, status, pauses };
};

export const deleteHabit = (id: string) =>
  update((d) => ({
    ...d,
    habits: d.habits.filter((h) => h.id !== id),
    logs: Object.fromEntries(Object.entries(d.logs).filter(([k]) => !k.startsWith(`${id}|`))),
  }));

export const resetAll = () => update(empty);
