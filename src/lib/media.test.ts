import { beforeEach, describe, expect, it } from 'vitest';
import { CLOUDS, order, safeUrl, upload } from './media';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as Storage;
});

describe('unggah bergantian', () => {
  it('pindah ke akun berikutnya bila gagal', async () => {
    store.set('dailychapter:cloud-next', '0');
    const tried: string[] = [];
    const sender = async (cloud: string) => {
      tried.push(cloud);
      if (tried.length === 1) throw new Error('penuh');
      return `https://res.cloudinary.com/${cloud}/x`;
    };
    const file = new File(['a'], 'a.mp3', { type: 'audio/mpeg' });
    expect(await upload(file, () => {}, sender)).toContain(CLOUDS[1]);
    expect(await upload(file, () => {}, sender)).toContain(CLOUDS[2]);
  });
  it('menaruh akun yang baru gagal di urutan terakhir', () => {
    expect(order(0, { [CLOUDS[0]]: 1000 }, 2000).at(-1)).toBe(CLOUDS[0]);
    expect(safeUrl('https://contoh.com/a.jpg')).toBe(false);
  });
});
