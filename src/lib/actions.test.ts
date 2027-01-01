import { describe as group, expect, it } from 'vitest';
// @ts-expect-error modul server tanpa tipe
import { cleanImage, parseReply } from '../../api/ai.js';
import { applyActions, parseActions } from './actions';
import { getData } from './store';

group('aksi dari AI', () => {
  it('membuang usulan yang tidak lengkap atau ngawur', () => {
    const out = parseActions([
      { type: 'class', title: 'Basis Data', days: [1, 1, 9], time: '08:00' },
      { type: 'class', title: 'Tanpa jam', days: [1] },
      { type: 'due', title: 'Laporan', date: 'besok' },
      { type: 'hapus', title: 'semua' },
      { type: 'expense', title: 'Makan', amount: -5 },
      { type: 'task', title: 'Beli buku' },
    ], '2027-01-01');
    expect(out.map((a) => a.title)).toEqual(['Basis Data', 'Beli buku']);
    expect(out[0].days).toEqual([1]);
    expect(out[1].date).toBe('2027-01-01');
  });
  it('menyimpan sekali saja walau ditekan dua kali', () => {
    const list = parseActions([{ type: 'class', title: 'Algoritma', days: [2], time: '10:00' }]);
    expect(applyActions(list)).toBe(1);
    expect(applyActions(list)).toBe(0);
    expect(Object.values(getData().school ?? {}).filter((x) => x.title === 'Algoritma')).toHaveLength(1);
  });
  it('membaca jawaban JSON dan menolak foto yang bukan gambar', () => {
    expect(parseReply('{"reply":"Siap","actions":[{"type":"task","title":"a"}]}').actions).toHaveLength(1);
    expect(parseReply('teks biasa')).toEqual({ text: 'teks biasa', actions: [] });
    expect(cleanImage({ mime: 'text/html', data: 'aGk=' })).toBeNull();
    expect(cleanImage({ mime: 'image/png', data: 'aGk=' })).not.toBeNull();
  });
});
