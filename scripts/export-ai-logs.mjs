// Unduh dan buka percakapan AI untuk bahan latih: LOG_SECRET="..." node scripts/export-ai-logs.mjs > latih.jsonl
import { open } from '../api/ai.js';

const secret = process.env.LOG_SECRET;
if (!secret) throw new Error('Isi LOG_SECRET yang sama dengan di Vercel.');
const res = await fetch('https://evermoreproject23-default-rtdb.asia-southeast1.firebasedatabase.app/dailychapter/ai/logs.json');
if (!res.ok) throw new Error(`Database menolak (${res.status}).`);
for (const day of Object.values((await res.json()) ?? {})) {
  for (const sealed of Object.values(day)) {
    try {
      const { question, answer } = open(sealed, secret);
      console.log(JSON.stringify({ question, answer }));
    } catch { /* bukan buatan server ini */ }
  }
}
