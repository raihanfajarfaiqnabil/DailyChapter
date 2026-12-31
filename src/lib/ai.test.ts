import { describe, expect, it } from 'vitest';
// @ts-expect-error fungsi server ditulis dalam JavaScript
import { ask, keys, open, questionId, seal } from '../../api/ai.js';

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
