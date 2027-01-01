/**
 * Pesan pribadi. Database Firebase bisa dibaca umum, jadi semua isi dikunci di sini dengan LOG_SECRET
 * dan jalurnya disamarkan; hanya peserta obrolan yang bisa memintanya lewat token masuknya.
 */
import { createHmac } from 'node:crypto';
import { open, seal } from './ai.js';

const DB = 'https://evermoreproject23-default-rtdb.asia-southeast1.firebasedatabase.app/dailychapter/dm';
const WEB_KEY = 'AIzaSyCq2DWdK4M20KvZ-5m51nsrlVn5vi7_YUo'; // kunci web Firebase, memang publik
const ORIGINS = ['https://dailychapter.vercel.app', 'https://localhost', 'capacitor://localhost'];
const DAILY_CAP = 300;
const UID = /^[A-Za-z0-9]{1,128}$/;

class Fail extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** `db(path, method, value, query)` harus melempar bila gagal. */
export const handle = async (body, me, db, secret, now = Date.now()) => {
  const hide = (text) => createHmac('sha256', secret).update(text).digest('hex').slice(0, 40);
  const read = (sealed) => {
    try {
      return sealed ? open(sealed, secret) : null;
    } catch {
      return null; // bukan buatan server ini
    }
  };
  const box = (uid) => `inbox/${hide(uid)}`;
  const entry = async (owner, other) => {
    const x = read(await db(`${box(owner)}/${hide(other)}`));
    return x?.owner === owner && x.peer === other ? x : null;
  };
  const put = (owner, other, value) => db(`${box(owner)}/${hide(other)}`, 'PUT', seal({ owner, peer: other, ...value }, secret));
  const blocked = async (owner, other) => !!(await db(`block/${hide(owner)}/${hide(other)}`));

  if (body?.op === 'list') {
    const all = Object.values((await db(box(me))) ?? {}).map(read).filter((x) => x?.owner === me);
    return { chats: all.sort((a, b) => b.at - a.at).map(({ peer, name, last, at, unread }) => ({ peer, name, last, at, unread })) };
  }

  const peer = body?.peer;
  if (typeof peer !== 'string' || !UID.test(peer) || peer === me) throw new Fail(400, 'Penerima tidak dikenal.');
  const thread = hide([me, peer].sort().join(':'));

  if (body.op === 'open') {
    const raw = (await db(`t/${thread}`, 'GET', undefined, 'orderBy=%22%24key%22&limitToLast=100')) ?? {};
    const messages = Object.entries(raw).sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([id, sealed]) => {
      const m = read(sealed);
      // Pesan yang disalin dari obrolan lain ditolak.
      return m?.thread === thread ? [{ id, mine: m.from === me, text: m.text, at: m.at }] : [];
    });
    const mine = await entry(me, peer);
    if (mine?.unread) await put(me, peer, { ...mine, unread: 0 });
    return { messages, name: mine?.name ?? '', blocked: await blocked(me, peer) };
  }

  if (body.op === 'block') {
    await db(`block/${hide(me)}/${hide(peer)}`, body.on ? 'PUT' : 'DELETE', body.on ? true : undefined);
    return { blocked: !!body.on };
  }

  if (body.op === 'send') {
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1000) : '';
    const name = String(body.name ?? '').trim().slice(0, 30) || 'Pengguna';
    const peerName = String(body.peerName ?? '').trim().slice(0, 30) || 'Pengguna';
    if (!text) throw new Fail(400, 'Pesan kosong.');
    if (await blocked(me, peer)) throw new Fail(403, 'Kamu memblokir pengguna ini. Buka blokir dulu.');
    if (await blocked(peer, me)) throw new Fail(403, 'Pesan tidak bisa dikirim ke pengguna ini.');
    const day = new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);
    const used = (await db(`usage/${hide(me)}/${day}`)) ?? 0;
    if (used >= DAILY_CAP) throw new Fail(429, 'Batas pesan hari ini tercapai.');
    const saved = await db(`t/${thread}`, 'POST', seal({ thread, from: me, text, at: now }, secret));
    const theirs = await entry(peer, me);
    const last = text.slice(0, 80);
    await Promise.all([
      put(me, peer, { name: peerName, last: `Kamu: ${last}`.slice(0, 80), at: now, unread: 0 }),
      put(peer, me, { name, last, at: now, unread: Math.min(99, (theirs?.unread ?? 0) + 1) }),
      db(`usage/${hide(me)}/${day}`, 'PUT', used + 1),
    ]);
    return { message: { id: saved?.name ?? String(now), mine: true, text, at: now } };
  }
  throw new Fail(400, 'Permintaan tidak dikenal.');
};

// Obrolan memeriksa tiap beberapa detik; token yang baru diverifikasi tidak perlu dicek ulang.
const known = new Map();
const verify = async (token) => {
  const hit = known.get(token);
  if (hit && hit.until > Date.now()) return hit.uid;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${WEB_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  const uid = res.ok ? (await res.json()).users?.[0]?.localId : null;
  if (uid) {
    if (known.size > 500) known.clear();
    known.set(token, { uid, until: Date.now() + 120_000 });
  }
  return uid;
};

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak didukung.' });
  const secret = process.env.LOG_SECRET;
  if (!secret) return res.status(503).json({ error: 'Pesan belum disiapkan di server.' });
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
  const uid = token && (await verify(token));
  if (!uid) return res.status(401).json({ error: 'Masuk dulu untuk berkirim pesan.' });
  const db = async (path, method = 'GET', value, query = '') => {
    const response = await fetch(`${DB}/${path}.json?auth=${encodeURIComponent(token)}${query ? `&${query}` : ''}`, { method, body: value === undefined ? undefined : JSON.stringify(value) });
    if (!response.ok) throw new Error(`db ${response.status}`);
    return response.json();
  };
  try {
    return res.status(200).json(await handle(req.body, uid, db, secret));
  } catch (e) {
    return res.status(e.status ?? 502).json({ error: e.status ? e.message : 'Pesan belum bisa dihubungi. Coba lagi.' });
  }
}
