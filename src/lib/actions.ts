import { newHabit } from '../components/HabitForm';
import { DAY_SHORT, toKey } from './date';
import { addExpense, addTask, aiPrefs, changeSchool, changeTask, getData, removeExpense, saveAi, saveHabit, saveSchool, withStatus } from './store';

export type ActionType = 'class' | 'study' | 'due' | 'task' | 'habit' | 'expense' | 'income' | 'memory';
export interface Action { type: ActionType; title: string; days: number[]; time: string; end: string; date: string; amount: number; op?: 'update' | 'delete'; target?: string; lead?: number }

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
    if (Number.isInteger(x.lead) && x.lead > 0 && x.lead <= 360) a.lead = x.lead;
    // Perbaikan atau penghapusan cukup menunjuk catatan lama; isian kosong berarti tidak diubah.
    if (x.op === 'update' || x.op === 'delete') {
      return [{ ...a, op: x.op, target: (typeof x.target === 'string' && x.target.trim().slice(0, 200)) || title }];
    }
    if (type === 'class' && (!days.length || !a.time)) return [];
    if (type === 'study' && (!days.length || !a.time || !a.end)) return [];
    if (type === 'due' && !a.date) return [];
    if ((type === 'expense' || type === 'income') && !a.amount) return [];
    if (type === 'task' || type === 'expense' || type === 'income') a.date ||= today;
    return [a];
  }).slice(0, 40);

export const describe = (a: Action) => [
  a.op ? `${a.op === 'delete' ? 'Hapus' : 'Ubah'} ${ACTION_LABEL[a.type].toLowerCase()} "${a.target}"` : ACTION_LABEL[a.type],
  a.lead ? `berangkat ${a.lead} menit sebelumnya` : '',
  a.days.length ? a.days.map((d) => DAY_SHORT[d]).join(', ') : '',
  a.date, a.time && (a.end ? `${a.time} sampai ${a.end}` : a.time),
  a.amount ? `Rp${a.amount.toLocaleString('id-ID')}` : '',
].filter(Boolean).join(', ');

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Ubah atau hapus catatan yang namanya cocok; mengembalikan jumlah yang kena. */
const revise = (a: Action) => {
  const data = getData();
  const target = a.target!;
  const remove = a.op === 'delete';
  const renamed = same(a.title, target) ? undefined : a.title;
  if (a.type === 'class' || a.type === 'study' || a.type === 'due') {
    let found = Object.entries(data.school ?? {}).filter(([, x]) => !x.gone && x.kind === a.type && same(x.title, target));
    // Nama sama di beberapa hari: pilih yang harinya disebut, bila ada.
    const onDay = found.filter(([, x]) => x.days?.some((d) => a.days.includes(d)));
    if (onDay.length) found = onDay;
    for (const [id, x] of found) {
      changeSchool(id, remove ? { gone: true } : {
        ...(renamed ? { title: renamed } : {}),
        ...(a.days.length ? { days: a.days } : {}),
        ...(a.time && a.type !== 'due' ? { time: a.time } : {}),
        ...(a.end && a.type === 'study' ? { end: a.end } : {}),
        ...(a.lead && a.type === 'class' ? { lead: a.lead } : {}),
        ...(a.type === 'due' && (a.date || a.time) ? { due: `${a.date || x.due!.slice(0, 10)}T${a.time || x.due!.slice(11)}` } : {}),
      });
    }
    return found.length;
  }
  if (a.type === 'task') {
    const found = Object.entries(data.tasks ?? {}).filter(([, t]) => !t.gone && same(t.text, target));
    for (const [id] of found) changeTask(id, remove ? { gone: true } : { ...(renamed ? { text: renamed } : {}), ...(a.date ? { date: a.date } : {}) });
    return found.length;
  }
  if (a.type === 'habit') {
    const found = data.habits.filter((h) => h.status === 'active' && same(h.name, target));
    // Dihapus lewat AI berarti diarsipkan, agar riwayatnya tidak hilang.
    for (const h of found) {
      saveHabit(remove ? withStatus(h, 'archived', toKey(new Date())) : {
        ...h, ...(renamed ? { name: renamed } : {}), ...(a.days.length ? { schedule: { type: 'days', days: a.days } } : {}), ...(a.time ? { reminder: a.time } : {}),
      });
    }
    return found.length;
  }
  if (a.type === 'memory') {
    const { memory } = aiPrefs(data);
    const kept = memory.filter((m) => !same(m, target));
    if (kept.length === memory.length) return 0;
    saveAi({ memory: remove ? kept : [...kept, a.title] });
    return 1;
  }
  // Keuangan: hanya catatan terbaru yang namanya cocok.
  const found = Object.entries(data.money ?? {}).filter(([, x]) => !x.gone && same(x.label, target) && (x.type === 'in') === (a.type === 'income'))
    .sort(([, x], [, y]) => y.at - x.at)[0];
  if (!found) return 0;
  const [id, x] = found;
  removeExpense(id);
  if (!remove) addExpense(a.amount || x.amount, renamed ?? x.label, a.date || x.date, { ...(x.type ? { type: x.type } : {}), ...(x.cat ? { cat: x.cat } : {}) });
  return 1;
};

/** Simpan ke data aplikasi; sinkron cloud dan pengingat mengikuti otomatis. Yang sudah ada dilewati. */
export const applyActions = (actions: Action[]) => {
  let saved = 0;
  for (const a of actions) {
    if (a.op) {
      if (revise(a)) saved++;
      continue;
    }
    const data = getData();
    const school = Object.values(data.school ?? {}).filter((x) => !x.gone && x.kind === a.type && x.title === a.title);
    if (a.type === 'class' || a.type === 'study') {
      if (school.some((x) => x.time === a.time && String(x.days) === String(a.days))) continue;
      saveSchool({ kind: a.type, title: a.title, days: a.days, time: a.time, ...(a.lead && a.type === 'class' ? { lead: a.lead } : {}), ...(a.type === 'study' ? { end: a.end } : {}) });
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
