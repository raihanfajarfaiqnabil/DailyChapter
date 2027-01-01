/**
 * Kode undangan. Catatan dikunci dengan LOG_SECRET supaya tidak bisa dipalsukan lewat database
 * yang terbuka. Poinnya sendiri dicatat di data pengguna oleh aplikasi.
 */
import { createHmac } from 'node:crypto';
import { open, seal } from './ai.js';

const DB = 'https://evermoreproject23-default-rtdb.asia-southeast1.firebasedatabase.app/dailychapter/invite';
const WEB_KEY = 'AIzaSyCq2DWdK4M20KvZ-5m51nsrlVn5vi7_YUo'; // kunci web Firebase, memang publik
const ORIGINS = ['https://dailychapter.vercel.app', 'https://localhost', 'capacitor://localhost'];
const NEW_ACCOUNT = 7 * 86_400_000;
export const MAX_FRIENDS = 20;

class Fail extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** `me` = { uid, createdAt }; `db(path, method, value)` harus melempar bila gagal. */
export const handle = async (body, me, db, secret, now = Date.now()) => {
  const hide = (text) => createHmac('sha256', secret).update(text).digest('hex').slice(0, 40);
  const read = (sealed) => {
    try {
      return sealed ? open(sealed, secret) : null;
    } catch {
      return null;
    }
  };
  const codeOf = (uid) => hide(`code:${uid}`).slice(0, 8).toUpperCase();
  const code = codeOf(me.uid);
  const used = async () => read(await db(`used/${hide(me.uid)}`))?.uid === me.uid;

  if (body?.op === 'status') {
    await db(`code/${code}`, 'PUT', seal({ code, uid: me.uid }, secret));
    const friends = Object.values((await db(`by/${hide(me.uid)}`)) ?? {}).map(read).filter((x) => x?.inviter === me.uid);
    return { code, count: Math.min(friends.length, MAX_FRIENDS), used: await used(), canUse: now - me.createdAt < NEW_ACCOUNT };
  }

  if (body?.op === 'claim') {
    const wanted = String(body.code ?? '').trim().toUpperCase();
    if (!/^[0-9A-F]{8}$/.test(wanted)) throw new Fail(400, 'Kode undangan tidak dikenal.');
    if (wanted === code) throw new Fail(400, 'Itu kode undanganmu sendiri.');
    if (await used()) throw new Fail(409, 'Akun ini sudah memakai kode undangan.');
    if (now - me.createdAt >= NEW_ACCOUNT) throw new Fail(403, 'Kode undangan hanya untuk akun baru (7 hari pertama).');
    const owner = read(await db(`code/${wanted}`));
    if (owner?.code !== wanted) throw new Fail(404, 'Kode undangan tidak dikenal.');
    await db(`by/${hide(owner.uid)}/${hide(me.uid)}`, 'PUT', seal({ inviter: owner.uid, friend: me.uid, at: now }, secret));
    await db(`used/${hide(me.uid)}`, 'PUT', seal({ uid: me.uid, by: owner.uid, at: now }, secret));
    return { ok: true };
  }
  throw new Fail(400, 'Permintaan tidak dikenal.');
};

const verify = async (token) => {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${WEB_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  const user = res.ok ? (await res.json()).users?.[0] : null;
  return user ? { uid: user.localId, createdAt: Number(user.createdAt) || 0 } : null;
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
  if (!secret) return res.status(503).json({ error: 'Undangan belum disiapkan di server.' });
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
  const me = token && (await verify(token));
  if (!me) return res.status(401).json({ error: 'Masuk dulu.' });
  const db = async (path, method = 'GET', value) => {
    const response = await fetch(`${DB}/${path}.json?auth=${encodeURIComponent(token)}`, { method, body: value === undefined ? undefined : JSON.stringify(value) });
    if (!response.ok) throw new Error(`db ${response.status}`);
    return response.json();
  };
  try {
    return res.status(200).json(await handle(req.body, me, db, secret));
  } catch (e) {
    return res.status(e.status ?? 502).json({ error: e.status ? e.message : 'Undangan belum bisa dihubungi. Coba lagi.' });
  }
}
