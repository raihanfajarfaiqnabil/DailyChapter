import { describe, expect, it } from 'vitest';
import { parseActions } from './actions';
// @ts-expect-error fungsi server ditulis dalam JavaScript
import { ask, cleanImages, keys, open, questionId, seal } from '../../api/ai.js';

describe('server AI', () => {
  it('berganti kunci bila satu kunci kena batas', async () => {
    const used: string[] = [];
    const fetcher = async (_: string, init: { headers: Record<string, string> }) => {
      const key = init.headers['x-goog-api-key'];
      used.push(key);
      if (key === 'a') return { ok: false, status: 429 };
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'halo' }] } }] }) };
    };
    const env = { GEMINI_API_KEYS: 'a,b' };
    expect(await ask([{ role: 'user', text: 'hai' }], env, fetcher)).toBe('halo');
    expect(await ask([{ role: 'user', text: 'hai' }], env, fetcher)).toBe('halo');
    expect(used).toContain('b');
    expect(await ask([{ role: 'user', text: 'hai' }], {}, fetcher)).toBeNull();
  });
  it('membaca kunci dari beberapa variabel tanpa ganda', () => {
    expect(keys({ GEMINI_API_KEYS: 'a, b', GEMINI_API_KEY_1: 'b', GEMINI_API_KEY_2: 'c' })).toEqual(['a', 'b', 'c']);
  });
  it('catatan tersimpan hanya terbuka dengan rahasia yang sama', () => {
    const sealed = seal({ q: 'pertanyaan' }, 'rahasia');
    expect(sealed).not.toContain('pertanyaan');
    expect(open(sealed, 'rahasia')).toEqual({ q: 'pertanyaan' });
    expect(() => open(sealed, 'lain')).toThrow();
    expect(questionId('Apa itu Habit?', 'r')).toBe(questionId('  apa itu habit ', 'r'));
  });
});

describe('memperbaiki lewat AI', () => {
  it('ubah dan hapus cukup menunjuk nama lama, tanpa isian lengkap', () => {
    const out = parseActions([{ type: 'class', title: 'Kalkulus', op: 'update', target: 'Kalkulus', time: '09:00' }, { type: 'task', title: 'Laporan', op: 'delete' }], '2027-01-01');
    expect(out[0]).toMatchObject({ op: 'update', target: 'Kalkulus', time: '09:00', days: [] });
    expect(out[1]).toMatchObject({ op: 'delete', target: 'Laporan' });
    expect(parseActions([{ type: 'class', title: 'Kalkulus', time: '09:00' }], '2027-01-01')).toEqual([]);
  });
});

describe('lampiran AI', () => {
  const one = { mime: 'image/jpeg', data: 'aGFsbw==' };
  it('menerima beberapa gambar dan bentuk lama, menolak lebih dari enam', () => {
    expect(cleanImages({ images: [one, one, one] })).toHaveLength(3);
    expect(cleanImages({ image: one })).toHaveLength(1);
    expect(cleanImages({})).toEqual([]);
    expect(cleanImages({ images: Array(7).fill(one) })).toBeNull();
    expect(cleanImages({ images: [one, { mime: 'text/html', data: 'x' }] })).toBeNull();
  });
});
