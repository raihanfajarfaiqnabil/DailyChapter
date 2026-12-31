import { addDays, weekStart } from './date';
import { daySummary, dayStreak, totalXp, XP_PER_DONE } from './stats';
import { fullDays, ibadahPoints, PRAYERS } from './ibadah';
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
  return [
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
