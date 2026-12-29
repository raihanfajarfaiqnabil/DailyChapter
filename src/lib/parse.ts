import { withTimes } from './times';
import type { Habit, Step } from './types';

/** Deteksi otomatis di perangkat (berbasis aturan): jalan offline, teks tidak dikirim ke mana pun. */
const ITEM = /^\s*(?:\d{1,2}[.)]|[-*•▪◦✅☑️✔]|\[\s?\])\s+/u;
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D#*_]/gu;
const DAYS = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const DAY = "(?:senin|selasa|rabu|kamis|jum'?at|sabtu|ahad|minggu)";
const PART_TIME: Record<string, string> = { pagi: '06:30', siang: '12:00', sore: '16:00', malam: '21:00' };

/** "jam 7 malam", "pukul 19.30", "setengah 8 pagi", "6 pagi", "7pm". */
const CLOCK =
  /\b(?:(?:jam|pukul|pkl|at)\s*(setengah\s+)?(\d{1,2})(?:[.:](\d{2}))?(?:\s*(pagi|siang|sore|malam|am|pm)\b)?|(\d{1,2})[.:](\d{2})(?!\d|\s*(?:liter|km|kg|gram|ml|juta|ribu)\b)(?:\s*(pagi|siang|sore|malam|am|pm)\b)?|(\d{1,2})\s*(pagi|siang|sore|malam|am|pm)\b)/gi;

const findTimes = (text: string) =>
  [...text.matchAll(CLOCK)].flatMap((m) => {
    // Angka desimal seperti "2.50 liter" bukan jam.
    if (m[5] && Number(m[5]) > 23) return [];
    let h = Number(m[2] ?? m[5] ?? m[8]);
    let min = Number(m[3] ?? m[6] ?? 0);
    if (m[1]) { h -= 1; min = 30; }
    const part = (m[4] ?? m[7] ?? m[9])?.toLowerCase();
    if (((part === 'sore' || part === 'pm') && h >= 1 && h < 12) || (part === 'malam' && h >= 5 && h < 12)) h += 12;
    else if (part === 'siang' && h >= 1 && h <= 5) h += 12;
    else if ((part === 'malam' || part === 'am') && h === 12) h = 0;
    return h >= 0 && h < 24 && min < 60 ? [`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`] : [];
  });

const dayIndex = (word: string) => DAYS.indexOf(word.replace("'", '').replace('ahad', 'minggu'));

/** Hari yang disebut: rentang ("senin-jumat"), daftar, "hari kerja", atau "akhir pekan". */
const findDays = (lower: string): number[] => {
  const text = lower.replace(/\b(?:seminggu|per\s*minggu|minggu\s+(?:depan|ini|lalu))\b/g, '');
  if (/\bhari kerja\b|\bweekdays?\b/.test(text)) return [1, 2, 3, 4, 5];
  if (/\bakhir pekan\b|\bweekends?\b/.test(text)) return [0, 6];
  const range = text.match(new RegExp(`\\b(${DAY})\\s*(?:-|–|sampai|hingga|s/d)\\s*(${DAY})\\b`));
  if (range) {
    const [from, to] = [dayIndex(range[1]), dayIndex(range[2])];
    return Array.from({ length: ((to - from + 7) % 7) + 1 }, (_, i) => (from + i) % 7).sort();
  }
  return [...new Set([...text.matchAll(new RegExp(`\\b${DAY}\\b`, 'g'))].map((m) => dayIndex(m[0])))].sort();
};

const stripSchedule = (s: string) =>
  s.replace(CLOCK, '')
    .replace(/\b(?:\d+\s*(?:x|kali)\s*(?:se|per\s*|dalam se)(?:minggu|hari)|(?:se(?:minggu|hari))\s*\d+\s*(?:x|kali))\b/gi, '')
    .replace(new RegExp(`(?:\\b(?:setiap|tiap)\\s+)?(?:\\bhari\\s+)?\\b${DAY}\\b(?:\\s*(?:,|dan|&|-|–|sampai|hingga|s/d)?\\s*\\b${DAY}\\b)*`, 'gi'), '')
    .replace(/\b(?:(?:setiap|tiap)\s+hari(?:\s+kerja)?|setiap|tiap|hari kerja|akhir pekan)\b/gi, '')
    .replace(/^\s*(?:(?:tolong\s+)?ingatkan\s+(?:saya|aku)?\s*(?:untuk\s+)?|(?:saya|aku|gue)\s+(?:mau|ingin|pengen|harus)\s+|(?:mau|ingin|pengen|harus)\s+)/i, '')
    .replace(/\s{2,}/g, ' ').replace(/^[\s,;:–—-]+|[\s,;:.–—-]+$/g, '').trim();

/** Memecah kalimat bebas: "bangun jam 5 lalu olahraga, baca buku dan minum air". */
const VERB = '(?:minum|baca|membaca|olahraga|lari|jalan|tidur|bangun|belajar|kurangi|mengurangi|stop|berhenti|hindari|jangan|sholat|salat|shalat|solat|mandi|makan|sarapan|tulis|menulis|meditasi|cuci|sikat|pakai|skincare|push ?up|senam|yoga|menabung|nabung|rapikan|bersihkan|siram|ngaji|mengaji|journaling|stretching|peregangan)';
const splitSentence = (line: string) =>
  line.split(new RegExp(`\\s*(?:;|[.!?]\\s+|\\s(?:lalu|terus|kemudian|habis itu|setelah itu)\\s|(?:,\\s*(?:dan\\s+)?|\\s(?:dan|serta|sama)\\s+)(?=(?:(?:aku|saya)\\s+)?(?:(?:mau|ingin|harus)\\s+)?${VERB}\\b))\\s*`, 'i'))
    .filter(Boolean);

const iconFor = (text: string) => {
  const t = text.toLowerCase();
  const table: [RegExp, string][] = [
    [/sholat|salat|shalat|solat|ngaji|mengaji/, 'sparkles'], [/minum|air putih/, 'droplet'], [/baca|buku/, 'book'], [/olahraga|gym|push ?up|latihan|lari/, 'dumbbell'], [/jalan/, 'walk'],
    [/tidur/, 'bed'], [/scroll|ponsel|hp\b|media sosial/, 'phone'], [/belajar/, 'brain'], [/inggris|bahasa/, 'languages'],
    [/malam/, 'moon'], [/pagi/, 'sun'], [/tulis|jurnal/, 'pen'], [/tabung|uang|keuangan/, 'wallet'], [/buah|sayur|makan/, 'apple'],
    [/skincare|serum|wajah/, 'sparkles'], [/rokok|stop|berhenti/, 'ban'],
  ];
  return table.find(([r]) => r.test(t))?.[1] ?? 'leaf';
};

const habitFrom = (line: string): Partial<Habit> => {
  const lower = line.toLowerCase();
  const count = (period: string) =>
    lower.match(new RegExp(`(\\d+)\\s*(?:x|kali)\\s*(?:se|per\\s*|dalam se)${period}`)) ?? lower.match(new RegExp(`se${period}\\s*(\\d+)\\s*(?:x|kali)`));
  const weekly = count('minggu');
  const daily = count('hari');
  const days = weekly ? [] : findDays(lower);
  const amount = daily ? null : lower.match(/(\d+)\s*(gelas|halaman|botol|liter|porsi|set|langkah|ayat)\b/);
  const name = stripSchedule(line).replace(/^./, (c) => c.toUpperCase()).slice(0, 60);
  const reduce = /^(kurangi|mengurangi|hindari|menghindari|stop|berhenti|jangan|tidak|tanpa|no)\b/i.test(name);
  const part = lower.match(/\b(pagi|siang|sore|malam)\b/)?.[1];
  let times = findTimes(line);
  if (!times.length && part && !reduce) times = [PART_TIME[part]];
  const target = reduce ? 1 : Number(daily?.[1] ?? amount?.[1] ?? 1);
  return {
    name, icon: iconFor(line), kind: reduce ? 'reduce' : 'build',
    ...(weekly ? { schedule: { type: 'weekly' as const, times: Math.min(6, Math.max(1, Number(weekly[1]))) } }
      : days.length && days.length < 7 ? { schedule: { type: 'days' as const, days } } : {}),
    ...(target > 1 ? { target: Math.min(999, target), unit: daily ? 'kali' : amount![2] } : {}),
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
  const fallback = part ? PART_TIME[part] : undefined;
  return {
    name: name.replace(/^./, (c) => c.toUpperCase()).slice(0, 60),
    icon: part === 'malam' ? 'moon' : part === 'pagi' ? 'sun' : iconFor(all),
    category: skincare ? 'Perawatan diri' : '',
    steps: lines.slice(0, 20).map(stepFrom),
    ...(found.length ? withTimes(found) : fallback ? withTimes([fallback]) : {}),
  };
};

export const parseText = (text: string): Partial<Habit>[] => {
  // "setengah 6 pagi" tanpa kata "jam" tetap dibaca sebagai jam.
  const normal = text.slice(0, 8000).replace(/(?<!(?:jam|pukul|pkl)\s*)\bsetengah\s+(?=\d{1,2}\s*(?:pagi|siang|sore|malam)\b)/gi, 'jam setengah ');
  const lines = normal.split(/\r?\n/).map((l) => l.trim());
  const result: Partial<Habit>[] = [];
  const single = (line: string) => {
    for (const piece of splitSentence(line)) {
      const h = habitFrom(piece);
      if (h.name && /\p{L}{2}/u.test(h.name)) result.push(h);
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (ITEM.test(line)) {
      // Daftar tanpa judul: tiap baris satu kebiasaan.
      single(line.replace(ITEM, ''));
      continue;
    }
    const header = line.replace(EMOJI, '').trim();
    if (!header) continue;
    // Judul diikuti daftar bernomor, atau judul bertitik dua diikuti baris biasa sampai baris kosong.
    const listed = ITEM.test(lines[i + 1] ?? '');
    let j = i + 1;
    while (j < lines.length && (listed ? ITEM.test(lines[j]) : header.endsWith(':') && lines[j] !== '' && !lines[j].endsWith(':'))) j++;
    if (j > i + 1) {
      result.push(routineFrom(header.replace(/:$/, ''), lines.slice(i + 1, j)));
      i = j - 1;
    } else single(header);
  }
  return result.slice(0, 20);
};
