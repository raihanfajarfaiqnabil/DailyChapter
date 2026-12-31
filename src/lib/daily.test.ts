import { describe, expect, it } from 'vitest';
import { byCategory, monthEntries, parseAmount, tasksFor, totals } from './daily';
import { mergeData } from './merge';
import type { Data } from './types';

const data = (over: Partial<Data> = {}): Data => ({
  version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [], logs: {}, ...over,
});

describe('tugas, air, dan pengeluaran', () => {
  it('membaca jumlah rupiah', () => {
    expect(['25000', '25.000', 'Rp 25rb', '1,5jt', '2 juta'].map(parseAmount)).toEqual([25000, 25000, 25000, 1500000, 2000000]);
    expect(['', 'abc', '-5', '0', '1.5', '2,5'].map(parseAmount)).toEqual([null, null, null, null, null, null]);
  });
  it('membawa tugas yang belum selesai ke hari ini saja', () => {
    const d = data({ tasks: {
      a: { text: 'lama', date: '2026-12-30', done: false, at: 1 },
      b: { text: 'selesai', date: '2026-12-30', done: true, at: 2 },
      c: { text: 'dihapus', date: '2026-12-31', done: false, at: 3, gone: true },
    } });
    expect(tasksFor(d, '2026-12-31', '2026-12-31').map(([id]) => id)).toEqual(['a']);
    expect(tasksFor(d, '2026-12-30', '2026-12-31').map(([id]) => id)).toEqual(['a', 'b']);
  });
  it('hanya menghitung bulan berjalan', () => {
    const d = data({ money: { a: { amount: 1, label: '', date: '2026-12-01', at: 1 }, b: { amount: 2, label: '', date: '2027-01-01', at: 2 } } });
    expect(monthEntries(d, '2027-01-05').map(([id]) => id)).toEqual(['b']);
  });
  it('menggabungkan dua perangkat; penghapusan dan pengosongan tetap berlaku', () => {
    const a = data({ tasks: { t: { text: 'x', date: '2026-12-31', done: false, at: 5 } }, water: { '2026-12-31': { n: 2, at: 1 } }, budget: { amount: 10, at: 1 } });
    const b = data({ tasks: { t: { text: 'x', date: '2026-12-31', done: false, at: 9, gone: true } }, water: { '2026-12-31': { n: 5, at: 3 } } });
    const m = mergeData(a, b);
    expect(m.tasks!.t.gone).toBe(true);
    expect(m.water!['2026-12-31'].n).toBe(5);
    expect(m.budget!.amount).toBe(10);
    const wiped = mergeData(a, data({ resetAt: 100 }));
    expect([wiped.tasks, wiped.water, wiped.budget]).toEqual([{}, {}, undefined]);
  });
  it('memisahkan pemasukan dari pengeluaran', () => {
    const list = [
      { amount: 100, label: '', date: '2026-12-01', at: 1, type: 'in' as const, cat: 'Gaji' },
      { amount: 30, label: '', date: '2026-12-01', at: 2, cat: 'Makan' },
      { amount: 5, label: '', date: '2026-12-01', at: 3 },
      { amount: 9, label: '', date: '2026-12-01', at: 4, gone: true },
    ];
    expect(totals(list)).toEqual({ in: 100, out: 35 });
    expect(byCategory(list, 'out')).toEqual([['Makan', 30], ['Lainnya', 5]]);
  });
});
