import { newHabit } from '../components/HabitForm';
import { DAY_SHORT, toKey } from './date';
import { addExpense, addTask, aiPrefs, getData, saveAi, saveHabit, saveSchool } from './store';

export type ActionType = 'class' | 'study' | 'due' | 'task' | 'habit' | 'expense' | 'income' | 'memory';
export interface Action { type: ActionType; title: string; days: number[]; time: string; end: string; date: string; amount: number }

export const ACTION_LABEL: Record<ActionType, string> = { class: 'Jadwal kuliah', study: 'Jam belajar', due: 'Tenggat', task: 'Tugas', habit: 'Kebiasaan', expense: 'Pengeluaran', income: 'Pemasukan', memory: 'Ingat ini' };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Usulan AI diperiksa ketat; yang kurang lengkap dibuang, bukan ditebak. */
export const parseActions = (raw: unknown, today = toKey(new Date())): Action[] =>
  (Array.isArray(raw) ? raw : []).flatMap((x): Action[] => {
    const type = x?.type as ActionType;
    const title = typeof x?.title === 'string' ? x.title.trim().slice(0, type === 'memory' ? 200 : 60) : '';
    if (!Object.hasOwn(ACTION_LABEL, type) || !title) return [];
    const days = [...new Set<number>((Array.isArray(x.days) ? x.days : []).filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort();
    const a: Action = {
      type, title, days, time: TIME.test(x.time) ? x.time : '', end: TIME.test(x.end) ? x.end : '',
      date: isDate(x.date) ? x.date : '', amount: Number.isFinite(x.amount) && x.amount > 0 && x.amount < 1e12 ? Math.round(x.amount) : 0,
    };
    if (type === 'class' && (!days.length || !a.time)) return [];
    if (type === 'study' && (!days.length || !a.time || !a.end)) return [];
    if (type === 'due' && !a.date) return [];
    if ((type === 'expense' || type === 'income') && !a.amount) return [];
    if (type === 'task' || type === 'expense' || type === 'income') a.date ||= today;
    return [a];
  }).slice(0, 40);

export const describe = (a: Action) => [
  ACTION_LABEL[a.type],
  a.days.length ? a.days.map((d) => DAY_SHORT[d]).join(', ') : '',
  a.date, a.time && (a.end ? `${a.time} sampai ${a.end}` : a.time),
  a.amount ? `Rp${a.amount.toLocaleString('id-ID')}` : '',
].filter(Boolean).join(', ');

/** Simpan ke data aplikasi; sinkron cloud dan pengingat mengikuti otomatis. Yang sudah ada dilewati. */
export const applyActions = (actions: Action[]) => {
  let saved = 0;
  for (const a of actions) {
    const data = getData();
    const school = Object.values(data.school ?? {}).filter((x) => !x.gone && x.kind === a.type && x.title === a.title);
    if (a.type === 'class' || a.type === 'study') {
      if (school.some((x) => x.time === a.time && String(x.days) === String(a.days))) continue;
      saveSchool({ kind: a.type, title: a.title, days: a.days, time: a.time, ...(a.type === 'study' ? { end: a.end } : {}) });
    } else if (a.type === 'due') {
      const due = `${a.date}T${a.time || '23:59'}`;
      if (school.some((x) => x.due === due)) continue;
      saveSchool({ kind: 'due', title: a.title, due });
    } else if (a.type === 'task') {
      if (Object.values(data.tasks ?? {}).some((t) => t.text === a.title && t.date === a.date)) continue;
      addTask(a.title, a.date);
    } else if (a.type === 'habit') {
      if (data.habits.some((h) => h.name.toLowerCase() === a.title.toLowerCase())) continue;
      saveHabit(newHabit({ name: a.title, ...(a.days.length ? { schedule: { type: 'days', days: a.days } } : {}), ...(a.time ? { reminder: a.time } : {}) }));
    } else if (a.type === 'memory') {
      const { memory } = aiPrefs(data);
      if (memory.includes(a.title)) continue;
      saveAi({ memory: [...memory, a.title].slice(-30) });
    } else addExpense(a.amount, a.title, a.date, a.type === 'income' ? { type: 'in' } : {});
    saved++;
  }
  return saved;
};
