import { describe, expect, it } from 'vitest';
import { deriveKey, open, seal } from './private';

describe('catatan pribadi terenkripsi', () => {
  it('hanya terbuka dengan sandi yang sama', async () => {
    const key = await deriveKey('sandi rahasia', 'u1');
    const sealed = await seal({ a: 'isi pribadi' }, key);
    expect(sealed).not.toContain('pribadi');
    expect(await open(sealed, key)).toEqual({ a: 'isi pribadi' });
    await expect(open(sealed, await deriveKey('salah sandi', 'u1'))).rejects.toThrow();
  });
});
