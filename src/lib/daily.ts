import type { Data, Expense, Task } from './types';

export const WATER_GOAL = 8;

/** Tugas yang tampil di suatu tanggal. Yang belum selesai terbawa ke hari ini. */
export const tasksFor = (data: Data, date: string, today: string): [string, Task][] =>
  Object.entries(data.tasks ?? {})
    .filter(([, t]) => !t.gone && (t.date === date || (date === today && !t.done && t.date < today)))
    .sort(([, a], [, b]) => Number(a.done) - Number(b.done) || a.at - b.at);

/** "25000", "25.000", "25rb", "1,5jt" menjadi angka rupiah; null bila tidak dikenali. */
export const parseAmount = (text: string): number | null => {
  const m = /^(?:rp\.?)?\s*([\d.,]+)\s*(rb|ribu|k|jt|juta)?$/i.exec(text.trim());
  if (!m) return null;
  const unit = m[2]?.toLowerCase();
  const n = unit
    ? Number(m[1].replace(',', '.'))
    : /^\d{1,3}(\.\d{3})+$|^\d+$/.test(m[1]) ? Number(m[1].replace(/\./g, '')) : NaN;
  const value = Math.round(n * (!unit ? 1 : unit.startsWith('j') ? 1_000_000 : 1000));
  return value > 0 && value <= 1_000_000_000_000 ? value : null;
};

export const rupiah = (n: number) => `Rp${new Intl.NumberFormat('id-ID').format(n)}`;

export const CATEGORIES = {
  out: ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Kesehatan', 'Hiburan', 'Sedekah', 'Lainnya'],
  in: ['Gaji', 'Uang saku', 'Usaha', 'Bonus', 'Hadiah', 'Lainnya'],
};

/** Catatan uang pada bulan dari `today`, terbaru di atas. */
export const monthEntries = (data: Data, today: string): [string, Expense][] =>
  Object.entries(data.money ?? {})
    .filter(([, e]) => !e.gone && e.date.slice(0, 7) === today.slice(0, 7))
    .sort(([, a], [, b]) => (b.date === a.date ? b.at - a.at : b.date < a.date ? -1 : 1));

export const totals = (list: Expense[]) => {
  const sum = { in: 0, out: 0 };
  for (const e of list) if (!e.gone) sum[e.type ?? 'out'] += e.amount;
  return sum;
};

/** Jumlah per kategori, terbesar di atas. */
export const byCategory = (list: Expense[], type: 'in' | 'out'): [string, number][] => {
  const sum: Record<string, number> = {};
  for (const e of list) if (!e.gone && (e.type ?? 'out') === type) sum[e.cat ?? 'Lainnya'] = (sum[e.cat ?? 'Lainnya'] ?? 0) + e.amount;
  return Object.entries(sum).sort(([, a], [, b]) => b - a);
};
