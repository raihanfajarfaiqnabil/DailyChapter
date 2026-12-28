import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fingerprint, mergeData } from './merge';
import { startSync, type Remote } from './sync';
import type { Data, Habit } from './types';

const habit = (id: string, updatedAt = 1): Habit => ({
  id, name: id, description: '', category: '', icon: 'book', kind: 'build', schedule: { type: 'weekly', times: 1 },
  target: 1, unit: '', startDate: '2026-01-01', status: 'active', pauses: [], updatedAt,
});
const data = (over: Partial<Data> = {}): Data => ({
  version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [], logs: {}, ...over,
});

describe('mergeData', () => {
  it('menggabungkan tanpa duplikasi dan hasilnya sama dari arah mana pun', () => {
    const a = data({ habits: [habit('x'), habit('y')] });
    const b = data({ habits: [habit('x')] });
    expect(mergeData(a, b).habits).toHaveLength(2);
    expect(fingerprint(mergeData(a, b))).toBe(fingerprint(mergeData(b, a)));
  });
  it('batal centang yang lebih baru mengalahkan centang lama', () => {
    const a = data({ logs: { 'x|d': { count: 1, done: true, updatedAt: 1 } } });
    const b = data({ logs: { 'x|d': { count: 0, done: false, updatedAt: 2 } } });
    expect(mergeData(a, b).logs['x|d'].done).toBe(false);
  });
  it('yang dihapus atau dikosongkan tidak hidup kembali', () => {
    const old = data({ habits: [habit('x')], logs: { 'x|d': { count: 1, done: true, updatedAt: 1 } } });
    for (const next of [data({ deleted: { x: 5 } }), data({ resetAt: 5 })]) {
      const m = mergeData(old, next);
      expect(m.habits).toHaveLength(0);
      expect(m.logs).toEqual({});
    }
  });
  it('tema tetap milik perangkat', () => {
    expect(mergeData(data({ theme: 'dark' }), data({ theme: 'light' })).theme).toBe('dark');
  });
});

describe('startSync dengan dua perangkat', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  let cloud: string | null;
  let writes: number;
  const watchers = new Set<(v: string | null) => void>();
  const remote: Remote = {
    subscribe: (cb) => {
      watchers.add(cb);
      cb(cloud);
      return () => void watchers.delete(cb);
    },
    transact: async (fn) => {
      cloud = fn(cloud);
      writes++;
      watchers.forEach((w) => w(cloud));
    },
  };
  const device = (initial: Data) => {
    let value = initial;
    const ls = new Set<() => void>();
    const local = {
      get: () => value,
      set: (d: Data) => {
        value = d;
        ls.forEach((l) => l());
      },
      subscribe: (l: () => void) => (ls.add(l), () => void ls.delete(l)),
    };
    startSync(remote, local, JSON.parse, () => {});
    return local;
  };

  it('saling menerima perubahan lalu berhenti menulis', async () => {
    cloud = null;
    writes = 0;
    watchers.clear();
    const a = device(data({ habits: [habit('x')] }));
    await vi.advanceTimersByTimeAsync(2000);
    const b = device(data({ habits: [habit('y')] }));
    await vi.advanceTimersByTimeAsync(2000);
    expect(a.get().habits.map((h) => h.id).sort()).toEqual(['x', 'y']);
    a.set({ ...a.get(), habits: a.get().habits.filter((h) => h.id !== 'x'), deleted: { x: 9 } });
    await vi.advanceTimersByTimeAsync(2000);
    expect(b.get().habits.map((h) => h.id)).toEqual(['y']);
    const settled = writes;
    await vi.advanceTimersByTimeAsync(5000);
    expect(writes).toBe(settled);
  });
});
