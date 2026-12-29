import { describe, expect, it } from 'vitest';
import { parseText } from './parse';

const SKINCARE = `☀️ Pemakaian Pagi Hari
1. Oil Free Acne Control Cleanser – Basahi wajah, tuangkan cleanser secukupnya.
2. Pore Minimizing Toner – Tuangkan toner pada kapas.
3. Anti Acne Serum – Teteskan serum secukupnya.
4. Pore Minimizer & Oil Control Gel Cream – Oleskan secara merata.
5. Acne Protection Sunscreen – Aplikasikan secara merata. Ulangi setiap 2–3 jam.
6. Acne Spot Gel 

🌙 Pemakaian Malam Hari
1. Oil Free Acne Control Cleanser – Bersihkan wajah terlebih dahulu.
2. Pore Minimizing Toner – Aplikasikan toner secara merata.
3. Anti Acne Serum – Gunakan serum secukupnya.
4. Pore Minimizer & Oil Control Gel Cream – Aplikasikan sebagai pelembap.
5. Acne Spot Gel – Oleskan tipis pada bagian jerawat yang aktif saja.`;

describe('parseText', () => {
  it('mengenali dua rutinitas skincare', () => {
    const [pagi, malam, ...rest] = parseText(SKINCARE);
    expect(rest).toHaveLength(0);
    expect(pagi).toMatchObject({ name: 'Skincare pagi', reminder: '06:30', icon: 'sun' });
    expect(malam).toMatchObject({ name: 'Skincare malam', reminder: '21:00' });
    expect([pagi.steps!.length, malam.steps!.length]).toEqual([6, 5]);
    expect(pagi.steps![0].title).toBe('Oil Free Acne Control Cleanser');
    expect(malam.steps![4].optional).toBe(true);
  });
  it('mengenali jam, target, frekuensi, dan yang dikurangi', () => {
    const [a, b, c] = parseText('Minum 8 gelas air jam 7 dan jam 13.30\nOlahraga 3x seminggu\nKurangi scrolling setiap senin, kamis');
    expect(a).toMatchObject({ target: 8, unit: 'gelas', reminder: '07:00', extraTimes: ['13:30'] });
    expect(b).toMatchObject({ name: 'Olahraga', schedule: { type: 'weekly', times: 3 } });
    expect(c).toMatchObject({ kind: 'reduce', name: 'Kurangi scrolling', schedule: { type: 'days', days: [1, 4] } });
  });
  it('teks kosong tidak menghasilkan apa pun', () => expect(parseText('  \n ✨ ')).toEqual([]));
  it('memecah kalimat bebas', () => {
    const out = parseText('aku mau bangun jam 5 pagi lalu olahraga, baca buku 10 halaman dan tidur jam 10 malam');
    expect(out.map((h) => h.name)).toEqual(['Bangun', 'Olahraga', 'Baca buku 10 halaman', 'Tidur']);
    expect(out.map((h) => h.reminder)).toEqual(['05:00', undefined, undefined, '22:00']);
  });
  it('mengenali rentang hari, setengah jam, dan hitungan harian', () => {
    const [a, b, c] = parseText('Lari senin-jumat setengah 6 pagi\nSikat gigi 2x sehari\nGym hari sabtu dan minggu pukul 4 sore');
    expect(a).toMatchObject({ name: 'Lari', reminder: '05:30', schedule: { type: 'days', days: [1, 2, 3, 4, 5] } });
    expect(b).toMatchObject({ name: 'Sikat gigi', target: 2, unit: 'kali' });
    expect(c).toMatchObject({ name: 'Gym', reminder: '16:00', schedule: { type: 'days', days: [0, 6] } });
  });
  it('judul bertitik dua menjadi rutinitas', () => {
    const [r, next] = parseText('Persiapan tidur:\nMatikan lampu\nRapikan meja\n\nMinum air');
    expect(r.steps!.map((s) => s.title)).toEqual(['Matikan lampu', 'Rapikan meja']);
    expect(next.name).toBe('Minum air');
  });
  it('daftar belanja angka tidak dianggap jam', () => expect(parseText('Minum 2.50 liter air')[0].reminder).toBeUndefined());
});
