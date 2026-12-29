import { withTimes } from './times';
import type { Habit, Step } from './types';

/** Deteksi otomatis di perangkat (berbasis aturan): jalan offline, teks tidak dikirim ke mana pun. */
const ITEM = /^\s*(?:\d{1,2}[.)]|[-*•▪◦✅☑️✔]|\[\s?\])\s+/u;
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D#*_]/gu;
const DAYS = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

const findTimes = (text: string) =>
  [...text.matchAll(/\b(?:(?:jam|pukul)\s*(\d{1,2})(?:[.:](\d{2}))?|(\d{1,2}):(\d{2}))(?!\d)/gi)].flatMap((m) => {
    const h = Number(m[1] ?? m[3]);
    const min = Number(m[2] ?? m[4] ?? 0);
    return h < 24 && min < 60 ? [`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`] : [];
  });

const stripSchedule = (s: string) =>
  s.replace(/\b(?:jam|pukul)\s*\d{1,2}(?:[.:]\d{2})?|\b\d{1,2}:\d{2}\b/gi, '')
    .replace(/\b\d+\s*(?:x|kali)\s*(?:se|per\s*)minggu\b/gi, '')
    .replace(/\b(?:setiap|tiap)\s+(?:hari\b|(?:(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu)(?:\s*(?:,|dan|&)\s*)?)+)/gi, '')
    .replace(/\s{2,}/g, ' ').replace(/[\s,;:–—-]+$/, '').trim();

const iconFor = (text: string) => {
  const t = text.toLowerCase();
  const table: [RegExp, string][] = [
    [/minum|air putih/, 'droplet'], [/baca|buku/, 'book'], [/olahraga|gym|push ?up|latihan|lari/, 'dumbbell'], [/jalan/, 'walk'],
    [/tidur/, 'bed'], [/scroll|ponsel|hp\b|media sosial/, 'phone'], [/belajar/, 'brain'], [/inggris|bahasa/, 'languages'],
    [/malam/, 'moon'], [/pagi/, 'sun'], [/tulis|jurnal/, 'pen'], [/tabung|uang|keuangan/, 'wallet'], [/buah|sayur|makan/, 'apple'],
    [/skincare|serum|wajah/, 'sparkles'], [/rokok|stop|berhenti/, 'ban'],
  ];
  return table.find(([r]) => r.test(t))?.[1] ?? 'leaf';
};

const habitFrom = (line: string): Partial<Habit> => {
  const lower = line.toLowerCase();
  const weekly = lower.match(/(\d+)\s*(?:x|kali)\s*(?:se|per\s*)minggu/);
  const dayText = lower.match(/(?:setiap|tiap)\s+(.+)/)?.[1] ?? '';
  const days = DAYS.flatMap((d, i) => (new RegExp(`\\b${d}\\b`).test(dayText) ? [i] : []));
  const amount = lower.match(/(\d+)\s*(gelas|halaman|botol|kali(?!\s*(?:se|per)))/);
  const reduce = /^(kurangi|mengurangi|hindari|menghindari|stop|berhenti|jangan|tidak|tanpa)\b/.test(lower);
  const times = findTimes(line);
  const name = stripSchedule(line).replace(/^./, (c) => c.toUpperCase()).slice(0, 60);
  return {
    name, icon: iconFor(line), kind: reduce ? 'reduce' : 'build',
    ...(weekly ? { schedule: { type: 'weekly' as const, times: Math.min(6, Math.max(1, Number(weekly[1]))) } }
      : days.length ? { schedule: { type: 'days' as const, days } } : {}),
    ...(amount && !reduce ? { target: Number(amount[1]), unit: amount[2] } : {}),
    ...(times.length ? withTimes(times) : {}),
  };
};

const stepFrom = (line: string, i: number): Step => {
  const text = line.replace(ITEM, '').replace(/\*\*/g, '').trim();
  const split = text.match(/^(.{2,60}?)(?:\s+[–—-]\s+|:\s+)(.*)$/);
  const title = (split?.[1] ?? text).slice(0, 60).trim();
  const note = (split ? split[2] : text.length > 60 ? text : '').slice(0, 240).trim();
  const optional = /opsional|spot|jerawat yang aktif|bila perlu|jika perlu/i.test(text);
  return { id: `l${i + 1}`, title, note, ...(optional ? { optional } : {}) };
};

const routineFrom = (header: string, lines: string[]): Partial<Habit> => {
  const all = `${header} ${lines.join(' ')}`.toLowerCase();
  const part = header.toLowerCase().match(/pagi|siang|sore|malam/)?.[0];
  const skincare = /cleanser|toner|serum|sunscreen|moisturi|skincare/.test(all);
  const clean = stripSchedule(header).replace(/\b(pemakaian|rutinitas|urutan|hari)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  const name = skincare ? `Skincare${part ? ` ${part}` : ''}` : clean || 'Rutinitas';
  const found = findTimes(header);
  const fallback = part ? { pagi: '06:30', siang: '12:00', sore: '16:00', malam: '21:00' }[part] : undefined;
  return {
    name: name.replace(/^./, (c) => c.toUpperCase()).slice(0, 60),
    icon: part === 'malam' ? 'moon' : part === 'pagi' ? 'sun' : iconFor(all),
    category: skincare ? 'Perawatan diri' : '',
    steps: lines.slice(0, 20).map(stepFrom),
    ...(found.length ? withTimes(found) : fallback ? withTimes([fallback]) : {}),
  };
};

export const parseText = (text: string): Partial<Habit>[] => {
  const lines = text.slice(0, 8000).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const result: Partial<Habit>[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (ITEM.test(line)) {
      // Daftar tanpa judul: tiap baris satu kebiasaan.
      const h = habitFrom(line.replace(ITEM, ''));
      if (h.name) result.push(h);
      continue;
    }
    const header = line.replace(EMOJI, '').trim();
    if (!header) continue;
    let j = i + 1;
    while (j < lines.length && ITEM.test(lines[j])) j++;
    if (j > i + 1) {
      result.push(routineFrom(header, lines.slice(i + 1, j)));
      i = j - 1;
    } else {
      const h = habitFrom(header);
      if (h.name) result.push(h);
    }
  }
  return result.slice(0, 20);
};

/** Menyaring keluaran AI sebelum dipakai. */
export const fromAi = (json: string): Partial<Habit>[] => {
  const list = (JSON.parse(json) as { habits?: unknown }).habits;
  if (!Array.isArray(list)) return [];
  return list.slice(0, 20).flatMap((raw) => {
    const r = raw as { name?: unknown; kind?: unknown; times?: unknown; target?: unknown; unit?: unknown; steps?: unknown };
    if (typeof r.name !== 'string' || !r.name.trim()) return [];
    const times = Array.isArray(r.times) ? r.times.filter((t): t is string => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) : [];
    const steps = (Array.isArray(r.steps) ? r.steps : []).slice(0, 20).flatMap((s: { title?: unknown; note?: unknown; optional?: unknown }, i) =>
      typeof s?.title === 'string' && s.title.trim()
        ? [{ id: `l${i + 1}`, title: s.title.slice(0, 60), note: typeof s.note === 'string' ? s.note.slice(0, 240) : '', ...(s.optional === true ? { optional: true } : {}) }]
        : []);
    const target = typeof r.target === 'number' && r.target > 1 && !steps.length ? Math.min(999, Math.round(r.target)) : 1;
    return [{
      name: r.name.trim().slice(0, 60), icon: iconFor(r.name), kind: r.kind === 'reduce' ? 'reduce' as const : 'build' as const,
      target, unit: target > 1 && typeof r.unit === 'string' ? r.unit.slice(0, 16) : '',
      ...(steps.length ? { steps } : {}), ...(times.length ? withTimes(times) : {}),
    }];
  });
};
