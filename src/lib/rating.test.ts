import { describe, expect, it } from 'vitest';
// @ts-expect-error fungsi server tanpa tipe
import { handle } from '../../api/rating.js';

const memory = () => {
  const store = new Map<string, unknown>();
  const db = async (path: string, method = 'GET', value?: unknown) => {
    if (method === 'PUT') return void store.set(path, value);
    return store.size ? Object.fromEntries(store) : null;
  };
  return { db, store };
};
const device = (n: number) => `perangkat-uji-000${n}`;

describe('rating', () => {
  it('mulai kosong, satu perangkat satu rating, dan bisa diubah', async () => {
    const { db } = memory();
    expect(await handle('GET', null, 'a', db, 's')).toMatchObject({ total: 0, average: 0 });
    await handle('POST', { stars: 5, device: device(1), text: 'bagus www.iklan.com' }, 'a', db, 's');
    const out = await handle('POST', { stars: 3, device: device(1), text: 'lumayan' }, 'a', db, 's');
    expect(out).toMatchObject({ total: 1, average: 3, counts: [0, 0, 1, 0, 0] });
    expect(out.reviews[0]).toMatchObject({ name: 'Tanpa nama', text: 'lumayan' });
  });

  it('membuang isian palsu, membatasi per jaringan, dan menolak bintang salah', async () => {
    const { db, store } = memory();
    store.set('palsu', { stars: 5 });
    for (let i = 0; i < 5; i++) await handle('POST', { stars: 4, device: device(i) }, 'a', db, 's');
    await expect(handle('POST', { stars: 4, device: device(9) }, 'a', db, 's')).rejects.toThrow('Terlalu banyak');
    await expect(handle('POST', { stars: 9, device: device(9) }, 'b', db, 's')).rejects.toThrow('bintang');
    expect(await handle('GET', null, 'a', db, 's')).toMatchObject({ total: 5, average: 4 });
  });
});
