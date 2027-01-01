import { describe, expect, it } from 'vitest';
// @ts-expect-error modul server tanpa tipe
import { instruction } from '../../api/ai.js';
import { progressSummary } from './coach';
import { empty } from './store';

describe('mode dan progres AI', () => {
  it('memuat target dan keuangan, tapi tidak jurnal atau alasan pribadi', () => {
    const data = { ...empty(), stops: { pmo: { start: '2026-12-01', best: 1, slips: 0, reason: 'RAHASIA', at: 1 } }, notes: { '2027-01-01': { text: 'RAHASIA' } } };
    const text = progressSummary({ ...data, money: { a: { amount: 15000, label: 'Makan', date: '2027-01-01', at: 1 } } }, '2027-01-01');
    expect(text).toContain('Poin 0');
    expect(text).toContain('PMO: sudah 31 hari');
    expect(text).toContain('Makan Rp15.000');
    expect(text).not.toContain('RAHASIA');
  });
  it('hanya menerima mode yang dikenal dan membatasi panjang progres', () => {
    expect(instruction('english', '')).toContain('guru bahasa Inggris');
    expect(instruction('constructor', '')).toBe(instruction('umum', ''));
    expect(instruction('umum', 'x'.repeat(9000)).length).toBeLessThan(instruction('umum', '').length + 3200);
  });
});
