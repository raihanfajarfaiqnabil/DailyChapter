import { describe, expect, it } from 'vitest';
import { fullDays, ibadahPoints, prayerSlot, PRAYERS } from './ibadah';
import { mergeData } from './merge';
import { cleanDays, slip } from './pmo';
import { balance } from './rewards';
import type { Data } from './types';

const data = (over: Partial<Data> = {}): Data => ({ version: 1, name: '', theme: 'system', createdAt: '2026-01-01', habits: [], logs: {}, ...over });
const day = Object.fromEntries(PRAYERS.map((p) => [`2026-12-31|${p.id}`, { n: 1, at: 1 }]));

describe('ibadah, celengan, dan stop pmo', () => {
  it('memberi poin sekali per amalan, penghitung hanya bila mencapai sasaran', () => {
    const d = data({ ibadah: { ...day, '2026-12-31|istighfar': { n: 500, at: 1 }, '2026-12-31|sholawat': { n: 99, at: 1 } } });
    expect(ibadahPoints(d)).toBe(30);
    expect(ibadahPoints(d, '2027-01-01')).toBe(0);
    expect(fullDays(d)).toEqual(['2026-12-31']);
  });
  it('Salat Jumat mengisi slot Zuhur dengan 2 rakaat dan poin yang sama', () => {
    const friday = { ...day, '2026-12-31|dzuhur': { n: 2, at: 1 } };
    expect(ibadahPoints(data({ ibadah: friday }))).toBe(25);
    expect(fullDays(data({ ibadah: friday }))).toHaveLength(1);
    expect(prayerSlot(PRAYERS[1], true, 2)).toEqual({ name: 'Jumat', rakaat: 2 });
    expect(prayerSlot(PRAYERS[1], false, 2)).toEqual({ name: 'Zuhur', rakaat: 4 });
  });
  it('penukaran celengan mengurangi poin dan ikut digabung', () => {
    const d = data({ ibadah: day, buys: { a: { item: 'uang', name: 'c', cost: 20, rp: 200, at: 2 } } });
    expect(balance(d)).toBe(5);
    const m = mergeData(d, data({ rate: { amount: 2000, at: 3 } }));
    expect([Object.keys(m.ibadah!).length, m.rate!.amount, m.buys!.a.rp]).toEqual([5, 2000, 200]);
  });
  it('terpeleset mengulang hitungan tanpa menghapus rekor', () => {
    const p = { start: '2026-12-01', best: 3, slips: 0, reason: '' };
    expect(cleanDays(p, '2026-12-31')).toBe(30);
    expect(slip({ ...p, sticks: 12, cost: 30000 }, '2026-12-31')).toMatchObject({ sticks: 12, start: '2026-12-31' });
    expect(slip(p, '2026-12-31')).toMatchObject({ best: 30, slips: 1, start: '2026-12-31' });
  });
});
