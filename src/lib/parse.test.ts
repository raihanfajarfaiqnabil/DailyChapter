import { describe, expect, it } from 'vitest';
import { fromAi, parseText } from './parse';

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
  it('menyaring keluaran AI', () => {
    const out = fromAi('{"habits":[{"name":"Baca","times":["25:00","08:15"]},{"name":""}]}');
    expect(out).toHaveLength(1);
    expect(out[0].reminder).toBe('08:15');
  });
});
