import { toKey } from './date';
import { balance } from './rewards';
import { daySummary, dayStreak, isActiveOn, streak, getLog } from './stats';
import type { Data } from './types';

export const MODES = [
  { id: 'umum', label: 'Umum', ideas: ['Buatkan jadwal pagi yang realistis', 'Semangati aku hari ini'] },
  { id: 'pelatih', label: 'Pelatih', ideas: ['Evaluasi kebiasaanku hari ini', 'Bantu aku bangkit setelah bolong'] },
  { id: 'english', label: 'English', ideas: ['Latih aku percakapan bahasa Inggris', 'Koreksi kalimat bahasa Inggrisku'] },
  { id: 'belajar', label: 'Belajar', ideas: ['Jelaskan materi dengan bahasa sederhana', 'Uji aku dengan lima soal'] },
] as const;
export type Mode = (typeof MODES)[number]['id'];

/** Ringkasan progres untuk AI. Catatan Stop, jurnal, dan keuangan sengaja tidak ikut. */
export const progressSummary = (data: Data, today = toKey(new Date())) => {
  const day = daySummary(data, today);
  const habits = data.habits.filter((h) => isActiveOn(h, today)).slice(0, 12)
    .map((h) => `- ${h.name.slice(0, 40)}: ${getLog(data, h.id, today)?.done ? 'sudah' : 'belum'} hari ini, beruntun ${streak(data, h, today).current}`);
  return [`Tanggal ${today}. Selesai ${day.done} dari ${day.total} hari ini. Hari beruntun ${dayStreak(data, today)}. Poin ${balance(data)}.`, ...habits].join('\n').slice(0, 1500);
};
