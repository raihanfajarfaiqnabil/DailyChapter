import { describe, expect, it } from 'vitest';
// @ts-expect-error fungsi server ditulis dalam JavaScript
import { handle } from '../../api/dm.js';

const store = () => {
  const data = new Map<string, unknown>();
  let n = 0;
  const db = async (path: string, method = 'GET', value?: unknown) => {
    if (method === 'PUT') data.set(path, value);
    else if (method === 'DELETE') data.delete(path);
    else if (method === 'POST') { const name = `k${String(++n).padStart(3, '0')}`; data.set(`${path}/${name}`, value); return { name }; }
    else {
      if (data.has(path)) return data.get(path);
      const children = [...data].filter(([k]) => k.startsWith(`${path}/`)).map(([k, v]) => [k.slice(path.length + 1), v]);
      return children.length ? Object.fromEntries(children) : null;
    }
    return value ?? null;
  };
  return { db, data };
};
const send = (db: unknown, from: string, to: string, text: string) => handle({ op: 'send', peer: to, text, name: from, peerName: to }, from, db, 'rahasia');

describe('pesan pribadi', () => {
  it('sampai ke penerima, tersimpan terkunci, dan orang ketiga tidak melihatnya', async () => {
    const { db, data } = store();
    await send(db, 'ani', 'budi', 'halo budi');
    expect(JSON.stringify([...data])).not.toContain('halo');
    expect(JSON.stringify([...data.keys()])).not.toContain('budi');
    const inbox = await handle({ op: 'list' }, 'budi', db, 'rahasia');
    expect(inbox.chats).toMatchObject([{ peer: 'ani', name: 'ani', unread: 1 }]);
    const chat = await handle({ op: 'open', peer: 'ani' }, 'budi', db, 'rahasia');
    expect(chat.messages).toMatchObject([{ text: 'halo budi', mine: false }]);
    expect((await handle({ op: 'list' }, 'budi', db, 'rahasia')).chats[0].unread).toBe(0);
    expect((await handle({ op: 'list' }, 'cici', db, 'rahasia')).chats).toEqual([]);
    expect((await handle({ op: 'open', peer: 'ani' }, 'cici', db, 'rahasia')).messages).toEqual([]);
  });
  it('pengguna yang diblokir tidak bisa mengirim', async () => {
    const { db } = store();
    await handle({ op: 'block', peer: 'ani', on: true }, 'budi', db, 'rahasia');
    await expect(send(db, 'ani', 'budi', 'hai')).rejects.toThrow('tidak bisa dikirim');
  });
  it('menolak penerima aneh dan pesan kosong', async () => {
    const { db } = store();
    await expect(send(db, 'ani', '../x', 'hai')).rejects.toThrow('Penerima');
    await expect(send(db, 'ani', 'budi', '  ')).rejects.toThrow('kosong');
  });
});
