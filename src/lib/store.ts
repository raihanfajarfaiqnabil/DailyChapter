import { useEffect, useSyncExternalStore } from 'react';
import { toKey } from './date';
import { logKey } from './stats';
import type { Data, Habit, Log, Status, Task, SchoolItem, Stop } from './types';

const KEY = 'dailychapter:v1';

export const empty = (): Data => ({ version: 1, name: '', theme: 'system', createdAt: toKey(new Date()), habits: [], logs: {} });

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

globalThis.window?.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load();
    emit();
  }
});

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const getData = () => state;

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

/** Selalu lebih baru dari versi sebelumnya, walau jam perangkat lain sedikit lebih cepat. */
const stamp = (previous = 0) => Math.max(Date.now(), previous + 1);

export const setLog = (habitId: string, date: string, log: Log | null) =>
  update((d) => {
    const key = logKey(habitId, date);
    const updatedAt = stamp(d.logs[key]?.updatedAt);
    return { ...d, logs: { ...d.logs, [key]: { ...(log ?? { count: 0, done: false }), updatedAt } } };
  });

export const saveHabit = (habit: Habit) =>
  update((d) => {
    const next = { ...habit, updatedAt: stamp(habit.updatedAt) };
    return {
      ...d,
      habits: d.habits.some((h) => h.id === habit.id)
        ? d.habits.map((h) => (h.id === habit.id ? next : h))
        : [...d.habits, next],
    };
  });

export const setNote = (date: string, change: { mood?: number; text?: string }) =>
  update((d) => {
    const old = d.notes?.[date];
    return { ...d, notes: { ...d.notes, [date]: { text: '', ...old, ...change, updatedAt: stamp(old?.updatedAt) } } };
  });

export const setName = (name: string) => update((d) => ({ ...d, name, nameAt: stamp(d.nameAt) }));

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
    deleted: { ...d.deleted, [id]: stamp() },
  }));

export const resetAll = () => update((d) => ({ ...empty(), theme: d.theme, resetAt: stamp(d.resetAt) }));

export const saveStop = (key: 'pmo' | 'rokok' | 'judol', value: Omit<Stop, 'at'>) =>
  update((d) => ({ ...d, stops: { ...d.stops, [key]: { ...value, at: stamp(d.stops?.[key]?.at) } } }));

const restamp = <T extends { at: number }>(map: Record<string, T> = {}, at: number) =>
  Object.fromEntries(Object.entries(map).map(([k, x]) => [k, { ...x, at }]));

/** Pemulihan cadangan menggantikan data di semua perangkat, bukan digabung. */
export const restore = (next: Data) =>
  update((d) => {
    const at = stamp(d.resetAt);
    return {
      ...next,
      resetAt: at,
      nameAt: at,
      deleted: {},
      habits: next.habits.map((h) => ({ ...h, updatedAt: at })),
      logs: Object.fromEntries(Object.entries(next.logs).map(([k, l]) => [k, { ...l, updatedAt: at }])),
      notes: Object.fromEntries(Object.entries(next.notes ?? {}).map(([k, n]) => [k, { ...n, updatedAt: at }])),
      claims: restamp(next.claims, at),
      buys: restamp(next.buys, at),
      rewards: restamp(next.rewards, at),
      title: next.title && { ...next.title, at },
      tasks: restamp(next.tasks, at),
      water: restamp(next.water, at),
      money: restamp(next.money, at),
      school: restamp(next.school, at),
      budget: next.budget && { ...next.budget, at },
      ibadah: restamp(next.ibadah, at),
      stops: restamp(next.stops as Record<string, Stop>, at),
      sleep: restamp(next.sleep, at),
      rate: next.rate && { ...next.rate, at },
      profile: next.profile && { ...next.profile, at },
      social: next.social && { ...next.social, at },
      ai: next.ai && { ...next.ai, at },
    };
  });

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const claimMission = (key: string, points: number) =>
  update((d) => (d.claims?.[key] ? d : { ...d, claims: { ...d.claims, [key]: { points, at: stamp() } } }));

export const buy = (item: string, name: string, cost: number) =>
  update((d) => ({ ...d, buys: { ...d.buys, [newId()]: { item, name, cost, at: stamp() } } }));

export const saveProfile = (change: Partial<{ bio: string; photo: string; cover: string }>) =>
  update((d) => ({ ...d, profile: { bio: '', photo: '', cover: '', ...d.profile, ...change, at: stamp(d.profile?.at) } }));

export const addReward = (name: string, cost: number) =>
  update((d) => ({ ...d, rewards: { ...d.rewards, [newId()]: { name, cost, at: stamp() } } }));

export const removeReward = (id: string) =>
  update((d) => ({ ...d, rewards: { ...d.rewards, [id]: { ...d.rewards![id], gone: true, at: stamp(d.rewards![id].at) } } }));

export const setTitle = (id: string) => update((d) => ({ ...d, title: { id, at: stamp(d.title?.at) } }));

export const addTask = (text: string, date: string) =>
  update((d) => ({ ...d, tasks: { ...d.tasks, [newId()]: { text, date, done: false, at: stamp() } } }));

/** Ubah tugas; hapus cukup menandai `gone` agar ikut terhapus di perangkat lain. */
export const changeTask = (id: string, change: Partial<Task>) =>
  update((d) => ({ ...d, tasks: { ...d.tasks, [id]: { ...d.tasks![id], ...change, at: stamp(d.tasks![id].at) } } }));

export const setWater = (date: string, n: number) =>
  update((d) => ({ ...d, water: { ...d.water, [date]: { n: Math.max(0, Math.min(30, n)), at: stamp(d.water?.[date]?.at) } } }));

export const addExpense = (amount: number, label: string, date: string, extra: { type?: 'in'; cat?: string } = {}) =>
  update((d) => ({ ...d, money: { ...d.money, [newId()]: { amount, label, date, at: stamp(), ...extra } } }));

export const removeExpense = (id: string) =>
  update((d) => ({ ...d, money: { ...d.money, [id]: { ...d.money![id], gone: true, at: stamp(d.money![id].at) } } }));

export const setBudget = (amount: number) => update((d) => ({ ...d, budget: { amount, at: stamp(d.budget?.at) } }));

export const setIbadah = (date: string, id: string, n: number) =>
  update((d) => {
    const key = `${date}|${id}`;
    return { ...d, ibadah: { ...d.ibadah, [key]: { n: Math.max(0, Math.min(100_000, n)), at: stamp(d.ibadah?.[key]?.at) } } };
  });

export const setRate = (amount: number) => update((d) => ({ ...d, rate: { amount, at: stamp(d.rate?.at) } }));

/** Celengan hadiah: poin jadi jatah uang (rp positif), atau jatah dipakai (rp negatif). */
export const moveJar = (cost: number, rp: number, name: string) =>
  update((d) => ({ ...d, buys: { ...d.buys, [newId()]: { item: 'uang', name, cost, rp, at: stamp() } } }));

export const saveSchool = (item: Omit<SchoolItem, 'at'>) =>
  update((d) => ({ ...d, school: { ...d.school, [newId()]: { ...item, at: stamp() } } }));

export const changeSchool = (id: string, patch: Partial<SchoolItem>) =>
  update((d) => (d.school?.[id] ? { ...d, school: { ...d.school, [id]: { ...d.school[id], ...patch, at: stamp(d.school[id].at) } } } : d));

/** Ikuti akun atau simpan unggahan; ketuk lagi untuk membatalkan. */
export const toggleSocial = (key: 'follow' | 'saved', id: string) =>
  update((d) => {
    const social = { follow: [], saved: [], ...d.social, at: stamp(d.social?.at) } as NonNullable<Data['social']>;
    const list = social[key] ?? [];
    return { ...d, social: { ...social, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-500) } };
  });

export type AiPrefs = NonNullable<Data['ai']>;
export const aiPrefs = (d: Data): AiPrefs => ({ style: 'default', warmth: 1, energy: 1, lists: 1, emoji: 0, custom: '', memory: [], library: [], at: 0, ...d.ai });
export const saveAi = (change: Partial<AiPrefs>) => update((d) => ({ ...d, ai: { ...aiPrefs(d), ...change, at: stamp(d.ai?.at) } }));
