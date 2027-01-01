import { describe, expect, it } from 'vitest';
import { mergeData } from './merge';
import { activeTitle, balance, earnedPoints, missions, titles } from './rewards';
import type { Data } from './types';

const base = (over: Partial<Data> = {}): Data => ({ version: 1, name: '', theme: 'system', createdAt: '2026-12-01', habits: [], logs: {}, ...over });
const logs = { 'a|2026-12-30': { count: 1, done: true } };

describe('poin dan misi', () => {
  it('menjumlahkan poin selesai dan klaim, dikurangi penukaran', () => {
    const d = base({ logs, claims: { 'o:first': { points: 20, at: 1 } }, buys: { x: { item: 'senja', name: 'Senja', cost: 25, at: 2 } } });
    expect(earnedPoints(d)).toBe(30);
    expect(balance(d)).toBe(5);
  });
  it('misi selesai dan tidak bisa diklaim dua kali', () => {
    const m = missions(base({ logs, claims: { 'd:2026-12-30:one': { points: 5, at: 1 } } }), '2026-12-30');
    expect(m.find((x) => x.key === 'd:2026-12-30:one')).toMatchObject({ claimed: true });
  });
  it('gelar terbuka dipakai otomatis', () => {
    const d = base({ logs });
    expect(titles(d, '2026-12-30')[0].value).toBe(1);
    expect(activeTitle(d, '2026-12-30')).toBe('Pembuka Bab');
  });
  it('klaim dan hadiah dari dua perangkat digabung', () => {
    const out = mergeData(base({ claims: { a: { points: 1, at: 5 } } }), base({ claims: { b: { points: 2, at: 6 } } }));
    expect(Object.keys(out.claims!).sort()).toEqual(['a', 'b']);
  });
  it('pengosongan menghapus klaim lama', () => {
    const out = mergeData(base({ resetAt: 10 }), base({ claims: { a: { points: 1, at: 5 } } }));
    expect(out.claims).toEqual({});
  });
});

describe('misi fitur lain', () => {
  it('misi Stop hanya untuk yang dipakai, dan mengikuti jawaban harian', () => {
    expect(missions(base(), '2026-12-30').some((m) => m.key.includes('stop'))).toBe(false);
    const d = base({ stops: { rokok: { start: '2026-12-30', best: 0, slips: 0, reason: '', log: { '2026-12-30': 1 }, at: 1 } } });
    const m = missions(d, '2026-12-30').find((x) => x.key === 'd:2026-12-30:stop-rokok');
    expect(m).toMatchObject({ value: 1, goal: 1 });
  });
  it('kunci misi tidak ada yang kembar', () => {
    const keys = missions(base(), '2026-12-30').map((m) => m.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
