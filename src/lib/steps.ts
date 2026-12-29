import type { Habit, Log } from './types';

/** Catatan setelah langkah tertentu dicentang: tuntas bila semua langkah wajib selesai. */
export const stepLog = (h: Habit, checked: string[]): Log | null => {
  const steps = h.steps ?? [];
  const ids = steps.filter((s) => checked.includes(s.id)).map((s) => s.id);
  const required = steps.filter((s) => !s.optional);
  const done = ids.length > 0 && required.every((s) => ids.includes(s.id));
  return ids.length ? { count: ids.length, done, steps: ids } : null;
};

/** Catatan "selesai" sekali ketuk; langkah opsional tidak ikut dicentang. */
export const completeLog = (h: Habit): Log => {
  if (!h.steps?.length) return { count: h.target, done: true };
  const required = h.steps.filter((s) => !s.optional);
  const ids = (required.length ? required : h.steps).map((s) => s.id);
  return { count: ids.length, done: true, steps: ids };
};
