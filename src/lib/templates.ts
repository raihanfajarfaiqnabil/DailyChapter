import { interval, withTimes } from './times';
import type { Habit, Step } from './types';

const steps = (list: [string, string, boolean?][]): Step[] =>
  list.map(([title, note, optional], i) => ({ id: `l${i + 1}`, title, note, optional }));

export const TEMPLATES: Partial<Habit>[] = [
  {
    name: 'Skincare pagi', icon: 'sun', category: 'Perawatan diri', reminder: '06:30',
    steps: steps([
      ['Oil Free Acne Control Cleanser', 'Basahi wajah, tuang cleanser secukupnya, pijat lembut ke seluruh wajah, lalu bilas hingga bersih.'],
      ['Pore Minimizing Toner', 'Tuang toner pada kapas atau telapak tangan, lalu ratakan ke wajah.'],
      ['Anti Acne Serum', 'Teteskan serum secukupnya, lalu ratakan ke seluruh wajah.'],
      ['Pore Minimizer & Oil Control Gel Cream', 'Oleskan merata untuk melembapkan kulit dan mengontrol minyak berlebih.'],
      ['Acne Protection Sunscreen', 'Ratakan pada wajah dan leher 15–20 menit sebelum beraktivitas di luar. Ulangi tiap 2–3 jam.'],
      ['Acne Spot Gel', '', true],
    ]),
  },
  {
    name: 'Skincare malam', icon: 'moon', category: 'Perawatan diri', reminder: '21:00',
    steps: steps([
      ['Oil Free Acne Control Cleanser', 'Bersihkan wajah terlebih dahulu.'],
      ['Pore Minimizing Toner', 'Aplikasikan toner secara merata.'],
      ['Anti Acne Serum', 'Gunakan serum secukupnya ke seluruh wajah.'],
      ['Pore Minimizer & Oil Control Gel Cream', 'Aplikasikan sebagai pelembap.'],
      ['Acne Spot Gel', 'Oleskan tipis pada jerawat yang aktif saja, tidak perlu ke seluruh wajah.', true],
    ]),
  },
  { name: 'Ulangi sunscreen', icon: 'sparkles', category: 'Perawatan diri', target: 3, unit: 'kali', ...withTimes(interval('09:00', '14:00', 150)) },
  {
    name: 'Olahraga ringan', icon: 'dumbbell', category: 'Kebugaran',
    steps: steps([['Pemanasan', '5 menit.'], ['Latihan inti', '15–20 menit.'], ['Pendinginan', '5 menit peregangan.']]),
  },
  {
    name: 'Persiapan tidur', icon: 'bed', category: 'Tidur', reminder: '22:00',
    steps: steps([['Simpan ponsel', 'Jauhkan dari tempat tidur.'], ['Redupkan lampu', ''], ['Siapkan keperluan besok', '', true]]),
  },
  { name: 'Minum air putih', icon: 'droplet', category: 'Kesehatan', target: 8, unit: 'gelas' },
  { name: 'Membaca 20 menit', icon: 'book', category: 'Belajar' },
  { name: 'Kurangi scrolling media sosial', icon: 'phone', category: 'Produktivitas', kind: 'reduce' },
];
