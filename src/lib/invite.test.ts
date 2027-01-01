import { describe, expect, it } from 'vitest';
// @ts-expect-error fungsi server tanpa tipe
import { handle } from '../../api/invite.js';
import { parseLink } from './links';

const memory = () => {
  const store = new Map<string, unknown>();
  return async (path: string, method = 'GET', value?: unknown) => {
    if (method === 'PUT') return void store.set(path, value);
    if (store.has(path)) return store.get(path);
    const children = [...store].filter(([k]) => k.startsWith(`${path}/`));
    return children.length ? Object.fromEntries(children) : null;
  };
};

describe('kode undangan', () => {
  const now = 1_000_000_000_000;
  const old = { uid: 'lama', createdAt: 0 };
  const fresh = { uid: 'baru', createdAt: now - 1000 };

  it('teman baru tercatat sekali', async () => {
    const db = memory();
    const { code } = await handle({ op: 'status' }, old, db, 's', now);
    await handle({ op: 'claim', code }, fresh, db, 's', now);
    await expect(handle({ op: 'claim', code }, fresh, db, 's', now)).rejects.toThrow('sudah memakai');
    expect(await handle({ op: 'status' }, old, db, 's', now)).toMatchObject({ count: 1 });
    expect(await handle({ op: 'status' }, fresh, db, 's', now)).toMatchObject({ used: true });
  });

  it('menolak kode sendiri dan akun lama', async () => {
    const db = memory();
    const { code } = await handle({ op: 'status' }, fresh, db, 's', now);
    await expect(handle({ op: 'claim', code }, fresh, db, 's', now)).rejects.toThrow('sendiri');
    await expect(handle({ op: 'claim', code }, old, db, 's', now)).rejects.toThrow('akun baru');
  });

  it('membaca tautan undangan dan unggahan', () => {
    expect(parseLink('?ajak=ab12cd34')).toEqual({ ajak: 'AB12CD34' });
    expect(parseLink('DC-AJAK-AB12CD34')).toEqual({ ajak: 'AB12CD34' });
    expect(parseLink('dailychapter://post/-Nx_1')).toEqual({ post: '-Nx_1' });
    expect(parseLink('?ajak=AB12CD345')).toEqual({});
  });
});
