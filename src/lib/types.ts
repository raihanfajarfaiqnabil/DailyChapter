export type Kind = 'build' | 'reduce';
export type Status = 'active' | 'completed' | 'archived';

/** 'days' = hari tertentu; 'weekly' = sejumlah kali per minggu, harinya bebas. */
export type Schedule =
  | { type: 'days'; days: number[] } // 0 = Minggu
  | { type: 'weekly'; times: number };

export interface Step {
  id: string;
  title: string;
  note: string;
  /** Tidak wajib untuk menuntaskan rutinitas. */
  optional?: boolean;
}

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  kind: Kind;
  schedule: Schedule;
  /** Hitungan per hari, mis. 8 gelas. Kebiasaan 'reduce' selalu 1. */
  target: number;
  unit: string;
  startDate: string; // YYYY-MM-DD, waktu lokal
  status: Status;
  /** Rentang saat kebiasaan tidak aktif, agar tidak dihitung terlewat. */
  pauses: { from: string; to?: string }[];
  updatedAt?: number;
  /** Jam pengingat "HH:mm" waktu lokal; kosong = tanpa pengingat. */
  reminder?: string;
  /** Jam tambahan selain `reminder`. */
  extraTimes?: string[];
  /** Rutinitas berlangkah, dikerjakan berurutan. */
  steps?: Step[];
}

export interface Log {
  count: number;
  done: boolean;
  /** Hanya untuk 'reduce': hari itu terpeleset. */
  slip?: boolean;
  /** Id langkah yang sudah dikerjakan. */
  steps?: string[];
  updatedAt?: number;
}

export interface Note {
  mood?: number; // 1-5, 0 = kosong
  text: string;
  updatedAt?: number;
}

export interface Task {
  text: string;
  date: string;
  done: boolean;
  at: number;
  gone?: boolean;
}

export interface SchoolItem {
  kind: 'class' | 'study' | 'due';
  title: string;
  days?: number[]; // 0 = Minggu
  time?: string; // jam mulai kelas atau belajar
  lead?: number; // menit antara berangkat dan mulai kelas (bawaan 60)
  end?: string;
  due?: string; // YYYY-MM-DDTHH:mm
  done?: boolean;
  gone?: boolean;
  at: number;
}

export interface Expense {
  amount: number;
  label: string;
  date: string;
  at: number;
  gone?: boolean;
  /** 'in' = pemasukan; kosong = pengeluaran. */
  type?: 'in';
  cat?: string;
}

/** Stop PMO, Stop Merokok, Stop Judol. */
export interface Stop {
  start: string; // tanggal mulai berhenti
  best: number;
  slips: number;
  reason: string;
  sticks?: number;
  cost?: number;
  done?: number[];
  /** Tanpa mode = sudah berhenti. */
  mode?: 'belum' | 'tidak';
  /** Jawaban harian: 1 = tidak melakukan, 0 = melakukan. */
  log?: Record<string, 0 | 1>;
  at: number;
}

export interface Data {
  version: 1;
  name: string;
  theme: 'system' | 'light' | 'dark';
  createdAt: string;
  habits: Habit[];
  /** Kunci `${habitId}|${date}`: satu catatan per kebiasaan per hari. */
  logs: Record<string, Log>;
  nameAt?: number;
  /** Catatan harian, satu per tanggal. */
  notes?: Record<string, Note>;
  /** Misi yang sudah diklaim, penukaran hadiah, dan hadiah buatan sendiri. */
  claims?: Record<string, { points: number; at: number }>;
  buys?: Record<string, { item: string; name: string; cost: number; at: number; rp?: number }>;
  rewards?: Record<string, { name: string; cost: number; at: number; gone?: boolean }>;
  title?: { id: string; at: number };
  /** Tugas sekali jalan, air minum per tanggal, dan catatan pengeluaran. */
  tasks?: Record<string, Task>;
  water?: Record<string, { n: number; at: number }>;
  money?: Record<string, Expense>;
  school?: Record<string, SchoolItem>;
  profile?: { bio: string; photo: string; cover: string; at: number };
  /** Akun Sosmed yang diikuti dan unggahan yang disimpan. */
  social?: { follow: string[]; saved: string[]; at: number };
  /** Pengaturan DailyChapter AI: gaya jawaban, instruksi, memori, dan jawaban yang disimpan. */
  ai?: {
    style: string; warmth: number; energy: number; lists: number; emoji: number; custom: string;
    memory: string[]; library: { id: string; text: string; at: number }[]; at: number;
  };
  stops?: Partial<Record<'pmo' | 'rokok' | 'judol', Stop>>;
  /** Kunci = tanggal bangun. */
  sleep?: Record<string, { start: number; end: number; manual?: boolean; at: number }>;
  budget?: { amount: number; at: number };
  /** Kunci `${tanggal}|${amalan}`. */
  ibadah?: Record<string, { n: number; at: number }>;
  /** Nilai rupiah per 100 poin untuk celengan hadiah. */
  rate?: { amount: number; at: number };
  /** Penanda untuk sinkronisasi: kapan semua data dikosongkan, dan kebiasaan yang dihapus permanen. */
  resetAt?: number;
  deleted?: Record<string, number>;
}
