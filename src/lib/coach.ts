import { cleanDays } from './pmo';
import { DAY_SHORT, toKey } from './date';
import { balance } from './rewards';
import { schoolItems } from './school';
import { daySummary, dayStreak, isActiveOn, streak, getLog } from './stats';
import type { Data } from './types';

export const MODES = [
  { id: 'umum', label: 'Umum', ideas: ['Buatkan jadwal pagi yang realistis', 'Semangati aku hari ini'] },
  { id: 'pelatih', label: 'Pelatih', ideas: ['Evaluasi kebiasaanku hari ini', 'Bantu aku bangkit setelah bolong'] },
  { id: 'english', label: 'English', ideas: ['Latih aku percakapan bahasa Inggris', 'Koreksi kalimat bahasa Inggrisku'] },
  { id: 'belajar', label: 'Belajar', ideas: ['Jelaskan materi dengan bahasa sederhana', 'Uji aku dengan lima soal'] },
] as const;
export type Mode = (typeof MODES)[number]['id'];

const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

/** Data pengguna untuk AI, hanya bila diizinkan. Catatan harian dan alasan pribadi sengaja tidak ikut. */
export const progressSummary = (data: Data, today = toKey(new Date())) => {
  const day = daySummary(data, today);
  const lines = [`Tanggal ${today}. Selesai ${day.done} dari ${day.total} hari ini. Hari beruntun ${dayStreak(data, today)}. Poin ${balance(data)}.`];
  const section = (title: string, rows: string[]) => rows.length && lines.push(title, ...rows.map((r) => `- ${r}`));

  section('Kebiasaan:', data.habits.filter((h) => isActiveOn(h, today)).slice(0, 12)
    .map((h) => `${h.name.slice(0, 40)}: ${getLog(data, h.id, today)?.done ? 'sudah' : 'belum'} hari ini, beruntun ${streak(data, h, today).current}`));
  const names = { pmo: 'PMO', rokok: 'merokok', judol: 'judi online' } as const;
  section('Target berhenti:', (Object.keys(names) as (keyof typeof names)[]).flatMap((k) => {
    const stop = data.stops?.[k];
    return stop?.start ? [`${names[k]}: ${stop.mode === 'belum' ? 'belum berhenti, berturut-turut tidak melakukan' : stop.mode === 'tidak' ? 'memang tidak melakukan, tercatat' : 'sudah'} ${cleanDays(stop, today)} hari, terpeleset ${stop.slips} kali`] : [];
  }));
  section('Tugas belum selesai:', Object.values(data.tasks ?? {}).filter((t) => !t.done && !t.gone).slice(0, 8).map((t) => `${t.text.slice(0, 60)} (${t.date})`));
  section('Tenggat:', schoolItems(data, 'due').filter(([, x]) => !x.done).slice(0, 6).map(([, x]) => `${x.title.slice(0, 60)} (${x.due})`));
  section('Jadwal kuliah atau sekolah:', schoolItems(data, 'class').slice(0, 10).map(([, x]) => `${x.title.slice(0, 40)}: ${x.days?.map((d) => DAY_SHORT[d]).join(', ')} mulai ${x.time}`));

  const money = Object.values(data.money ?? {}).filter((x) => !x.gone && x.date.startsWith(today.slice(0, 7)));
  if (money.length) {
    const sum = (list: typeof money) => list.reduce((n, x) => n + x.amount, 0);
    const out = money.filter((x) => x.type !== 'in');
    const groups = new Map<string, number>();
    out.forEach((x) => { const key = x.cat || x.label; groups.set(key, (groups.get(key) ?? 0) + x.amount); });
    lines.push(`Keuangan bulan ini: pemasukan ${rp(sum(money) - sum(out))}, pengeluaran ${rp(sum(out))}${data.budget?.amount ? `, anggaran ${rp(data.budget.amount)}` : ''}.`);
    section('Pengeluaran terbesar:', [...groups].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k.slice(0, 40)} ${rp(n)}`));
  }
  return lines.join('\n').slice(0, 3000);
};
