/**
 * Rating halaman unduh. Tiap catatan dikunci dengan LOG_SECRET, jadi isian yang ditulis langsung
 * ke database yang terbuka tidak ikut dihitung. Satu perangkat satu rating (bisa diubah).
 */
import { createHmac } from 'node:crypto';
import { open, seal } from './ai.js';

const DB = 'https://evermoreproject23-default-rtdb.asia-southeast1.firebasedatabase.app/dailychapter/rating';
const PER_NETWORK = 5;

class Fail extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const clean = (v, max) => String(v ?? '').replace(/(https?:\/\/|www\.)\S+/gi, '').replace(/\s+/g, ' ').trim().slice(0, max);

/** `db(path, method, value)` harus melempar bila gagal. */
export const handle = async (method, body, ip, db, secret, now = Date.now()) => {
  const hide = (text) => createHmac('sha256', secret).update(text).digest('hex').slice(0, 40);
  const all = async () =>
    Object.entries((await db('')) ?? {}).flatMap(([id, sealed]) => {
      try {
        const r = open(sealed, secret);
        return r?.id === id ? [r] : [];
      } catch {
        return [];
      }
    });

  if (method === 'POST') {
    const stars = Number(body?.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Fail(400, 'Pilih 1 sampai 5 bintang.');
    if (!/^[\w-]{16,64}$/.test(String(body.device ?? ''))) throw new Fail(400, 'Muat ulang halaman, lalu coba lagi.');
    const id = hide(`rating:${body.device}`);
    const net = hide(`net:${ip}`);
    const list = await all();
    if (!list.some((r) => r.id === id) && list.filter((r) => r.net === net).length >= PER_NETWORK)
      throw new Fail(429, 'Terlalu banyak rating dari jaringan ini.');
    await db(id, 'PUT', seal({ id, net, stars, name: clean(body.name, 30), text: clean(body.text, 400), at: now }, secret));
  }

  const list = await all();
  const counts = [1, 2, 3, 4, 5].map((s) => list.filter((r) => r.stars === s).length);
  return {
    total: list.length,
    average: list.length ? Math.round((list.reduce((n, r) => n + r.stars, 0) / list.length) * 10) / 10 : 0,
    counts,
    reviews: list.filter((r) => r.text).sort((a, b) => b.at - a.at).slice(0, 30)
      .map(({ id, stars, name, text, at }) => ({ id, stars, name: name || 'Tanpa nama', text, at })),
  };
};

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak didukung.' });
  const secret = process.env.LOG_SECRET;
  if (!secret) return res.status(503).json({ error: 'Rating belum disiapkan di server.' });
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'tanpa-ip';
  const db = async (path, method = 'GET', value) => {
    const response = await fetch(`${DB}${path && `/${path}`}.json`, { method, body: value === undefined ? undefined : JSON.stringify(value) });
    if (!response.ok) throw new Error(`db ${response.status}`);
    return response.json();
  };
  try {
    return res.status(200).json(await handle(req.method, req.body, ip, db, secret));
  } catch (e) {
    return res.status(e.status ?? 502).json({ error: e.status ? e.message : 'Rating belum bisa dihubungi. Coba lagi.' });
  }
}
