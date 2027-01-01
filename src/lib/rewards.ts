import { addDays, weekStart } from './date';
import { daySummary, dayStreak, totalXp, XP_PER_DONE } from './stats';
import { fullDays, ibadahPoints, PRAYERS } from './ibadah';
import { WATER_GOAL } from './daily';
import { cleanDays } from './pmo';
import type { Data } from './types';

const doneDates = (data: Data) => Object.entries(data.logs).filter(([, l]) => l.done).map(([k]) => k.split('|')[1]);
const sum = (list: { points?: number; cost?: number }[], key: 'points' | 'cost') => list.reduce((n, x) => n + (x[key] ?? 0), 0);

/** Semua poin yang pernah didapat: dari penyelesaian dan dari misi yang diklaim. */
export const earnedPoints = (data: Data) => totalXp(data) + ibadahPoints(data) + sum(Object.values(data.claims ?? {}), 'points');
export const balance = (data: Data) => Math.max(0, earnedPoints(data) - sum(Object.values(data.buys ?? {}), 'cost'));

export const weekPoints = (data: Data, today: string) => pointsSince(data, weekStart(today), today);
export const monthPoints = (data: Data, today: string) => pointsSince(data, `${today.slice(0, 7)}-01`, today);

const pointsSince = (data: Data, from: string, today: string) => {
  const logs = doneDates(data).filter((d) => d >= from && d <= today).length * XP_PER_DONE;
  const claims = Object.entries(data.claims ?? {}).filter(([k]) => {
    const [kind, date] = k.split(':');
    return kind !== 'o' && date >= from;
  });
  return logs + ibadahPoints(data, from, today) + sum(claims.map(([, c]) => c), 'points');
};

export interface Mission {
  key: string;
  group: 'Hari ini' | 'Minggu ini' | 'Sekali seumur';
  title: string;
  value: number;
  goal: number;
  points: number;
  claimed: boolean;
}

export const missions = (data: Data, today: string): Mission[] => {
  const dates = doneDates(data);
  const day = daySummary(data, today);
  const ws = weekStart(today);
  const inWeek = dates.filter((d) => d >= ws && d <= addDays(ws, 6));
  const make = (key: string, group: Mission['group'], title: string, value: number, goal: number, points: number): Mission =>
    ({ key, group, title, value: Math.min(value, goal), goal, points, claimed: !!data.claims?.[key] });
  const thisWeek = (d: string) => d >= ws && d <= today;
  const amal = (id: string, date: string) => data.ibadah?.[`${date}|${id}`]?.n ?? 0;
  const daysOfWeek = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((d) => d <= today);
  const tasks = Object.values(data.tasks ?? {}).filter((t) => !t.gone && t.done);
  const money = Object.values(data.money ?? {}).filter((x) => !x.gone);
  const notes = Object.entries(data.notes ?? {}).filter(([, n]) => n.text.trim() || n.mood).map(([d]) => d);
  const water = (date: string) => data.water?.[date]?.n ?? 0;
  const school = Object.values(data.school ?? {}).filter((x) => !x.gone);
  const yes = (v: unknown) => (v ? 1 : 0);
  // Misi Stop hanya muncul untuk yang sudah dipakai.
  const stops = ([['pmo', 'PMO'], ['rokok', 'merokok'], ['judol', 'main judol']] as const).flatMap(([id, verb]) => {
    const s = data.stops?.[id];
    if (!s) return [];
    const days = cleanDays(s, today);
    return [
      make(`d:${today}:stop-${id}`, 'Hari ini', `Hari ini tidak ${verb}`, yes(s.log?.[today] === 1), 1, 10),
      make(`w:${ws}:stop-${id}`, 'Minggu ini', `5 hari tercatat tidak ${verb}`, daysOfWeek.filter((d) => s.log?.[d] === 1).length, 5, 50),
      make(`o:stop7-${id}`, 'Sekali seumur', `7 hari berturut tidak ${verb}`, days, 7, 70),
      make(`o:stop30-${id}`, 'Sekali seumur', `30 hari berturut tidak ${verb}`, days, 30, 250),
    ];
  });
  return [
    ...stops,
    make(`d:${today}:water`, 'Hari ini', `Minum ${WATER_GOAL} gelas air`, water(today), WATER_GOAL, 10),
    make(`d:${today}:istighfar`, 'Hari ini', 'Istighfar 100 kali', amal('istighfar', today), 100, 10),
    make(`d:${today}:sholawat`, 'Hari ini', 'Selawat 100 kali', amal('sholawat', today), 100, 10),
    make(`d:${today}:dzikir`, 'Hari ini', 'Zikir 99 kali', amal('dzikir', today), 99, 10),
    make(`d:${today}:tilawah`, 'Hari ini', 'Baca Al-Qur’an', amal('tilawah', today), 1, 10),
    make(`d:${today}:task`, 'Hari ini', 'Selesaikan 1 tugas di daftar', tasks.filter((t) => t.date === today).length, 1, 5),
    make(`d:${today}:note`, 'Hari ini', 'Tulis jurnal atau isi suasana hati', yes(notes.includes(today)), 1, 5),
    make(`d:${today}:money`, 'Hari ini', 'Catat keuangan', yes(money.some((x) => x.date === today)), 1, 5),
    make(`d:${today}:sleep`, 'Hari ini', 'Catat jam tidur', yes(data.sleep?.[today]), 1, 5),
    make(`w:${ws}:water`, 'Minggu ini', 'Air minum cukup 5 hari', daysOfWeek.filter((d) => water(d) >= WATER_GOAL).length, 5, 40),
    make(`w:${ws}:tilawah`, 'Minggu ini', 'Baca Al-Qur’an 3 hari', daysOfWeek.filter((d) => amal('tilawah', d)).length, 3, 40),
    make(`w:${ws}:sedekah`, 'Minggu ini', 'Bersedekah sekali', daysOfWeek.filter((d) => amal('sedekah', d)).length, 1, 20),
    make(`w:${ws}:tasks`, 'Minggu ini', '10 tugas selesai', tasks.filter((t) => thisWeek(t.date)).length, 10, 40),
    make(`w:${ws}:notes`, 'Minggu ini', 'Jurnal 3 hari', notes.filter(thisWeek).length, 3, 30),
    make(`w:${ws}:money`, 'Minggu ini', 'Catat keuangan 5 hari', new Set(money.map((x) => x.date).filter(thisWeek)).size, 5, 40),
    make('o:task', 'Sekali seumur', 'Tugas pertama selesai', tasks.length, 1, 10),
    make('o:class', 'Sekali seumur', 'Isi jadwal kuliah atau sekolah', school.length, 1, 20),
    make('o:budget', 'Sekali seumur', 'Pasang anggaran bulanan', yes(data.budget?.amount), 1, 20),
    make('o:reward', 'Sekali seumur', 'Buat hadiahmu sendiri', Object.values(data.rewards ?? {}).filter((r) => !r.gone).length, 1, 10),
    make('o:photo', 'Sekali seumur', 'Pasang foto profil', yes(data.profile?.photo), 1, 15),
    make('o:follow', 'Sekali seumur', 'Ikuti 1 akun di Sosmed', data.social?.follow.length ?? 0, 1, 10),
    make('o:saved', 'Sekali seumur', 'Simpan 1 unggahan', data.social?.saved.length ?? 0, 1, 10),
    make('o:memory', 'Sekali seumur', 'Beri memori ke DailyChapter AI', data.ai?.memory.length ?? 0, 1, 15),
    make('o:full7', 'Sekali seumur', '7 hari salat lima waktu lengkap', fullDays(data).length, 7, 100),
    make(`d:${today}:one`, 'Hari ini', 'Selesaikan 1 kebiasaan', day.done, 1, 5),
    make(`d:${today}:three`, 'Hari ini', 'Selesaikan 3 kebiasaan', day.done, 3, 15),
    // Butuh minimal 2 jadwal, agar tidak bisa dipancing dengan satu kebiasaan.
    make(`d:${today}:all`, 'Hari ini', 'Tuntaskan semua jadwal hari ini', day.done, Math.max(2, day.total), 20),
    make(`d:${today}:sholat`, 'Hari ini', 'Salat lima waktu lengkap', PRAYERS.filter((p) => data.ibadah?.[`${today}|${p.id}`]?.n).length, 5, 20),
    make(`w:${ws}:sholat`, 'Minggu ini', 'Salat lengkap 5 hari', fullDays(data).filter((d) => d >= ws && d <= today).length, 5, 75),
    make(`w:${ws}:days`, 'Minggu ini', 'Aktif 5 hari', new Set(inWeek).size, 5, 50),
    make(`w:${ws}:twenty`, 'Minggu ini', '20 kali selesai', inWeek.length, 20, 60),
    make('o:first', 'Sekali seumur', 'Penyelesaian pertama', dates.length, 1, 20),
    make('o:routine', 'Sekali seumur', 'Buat rutinitas berlangkah', data.habits.some((h) => h.steps?.length) ? 1 : 0, 1, 20),
    make('o:streak7', 'Sekali seumur', '7 hari beruntun', dayStreak(data, today), 7, 100),
    make('o:hundred', 'Sekali seumur', '100 kali selesai', dates.length, 100, 200),
  ];
};

export interface Title {
  id: string;
  name: string;
  hint: string;
  value: number;
  goal: number;
}

/** Gelar terbuka dari jumlah tugas, poin, dan hari beruntun. */
export const titles = (data: Data, today: string): Title[] => {
  const n = doneDates(data).length;
  const p = earnedPoints(data);
  const s = dayStreak(data, today);
  const make = (id: string, name: string, hint: string, value: number, goal: number) => ({ id, name, hint, value: Math.min(value, goal), goal });
  return [
    make('pemula', 'Pembuka Bab', 'Selesaikan 1 tugas', n, 1),
    make('rajin', 'Si Rajin', 'Selesaikan 25 tugas', n, 25),
    make('irama', 'Penjaga Irama', '7 hari beruntun', s, 7),
    make('pejuang', 'Pejuang Harian', 'Selesaikan 100 tugas', n, 100),
    make('kolektor', 'Kolektor Poin', 'Kumpulkan 1.000 poin', p, 1000),
    make('baja', 'Tekad Baja', '30 hari beruntun', s, 30),
    make('master', 'Master Kebiasaan', 'Selesaikan 500 tugas', n, 500),
    make('istiqamah', 'Istiqamah', '30 hari salat lima waktu lengkap', fullDays(data).length, 30),
    make('legenda', 'Legenda Bab', 'Kumpulkan 10.000 poin', p, 10000),
  ];
};

/** Gelar yang dipakai; bila belum memilih, gelar tertinggi yang terbuka. */
export const activeTitle = (data: Data, today: string): string => {
  const open = titles(data, today).filter((t) => t.value >= t.goal);
  return (open.find((t) => t.id === data.title?.id) ?? open[open.length - 1])?.name ?? 'Anggota Baru';
};

/** Bingkai untuk kartu yang dibagikan: hadiah dalam aplikasi. */
export const FRAMES = [
  { id: 'biru', name: 'Kartu Biru Malam', cost: 0, from: '#0b46d6', to: '#040b26', accent: '#7ea6ff' },
  { id: 'senja', name: 'Kartu Senja', cost: 150, from: '#ff7a3d', to: '#7a1f5c', accent: '#ffd9a0' },
  { id: 'hutan', name: 'Kartu Hutan', cost: 300, from: '#1f8a5a', to: '#08261b', accent: '#c7f59a' },
  { id: 'emas', name: 'Kartu Emas', cost: 800, from: '#b98a1e', to: '#2b1d04', accent: '#ffe9a6' },
];

export const owns = (data: Data, item: string) => item === 'biru' || Object.values(data.buys ?? {}).some((b) => b.item === item);
