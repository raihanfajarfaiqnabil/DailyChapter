import { describe, expect, it } from 'vitest';
import { classify, guessName, mergeSteps, whenFor } from './products';

describe('jenis produk skincare', () => {
  it.each([
    ['Oil Free Acne Control Cleanser', 'cleanser'],
    ['PORE MINIMIZING TONER', 'toner'],
    ['Anti Acne Serum', 'serum'],
    ['Acne Protection Sunscreen SPF 35', 'sunscreen'],
    ['Daily Moisturizer SPF 30 PA+++', 'sunscreen'],
    ['Oil Control Gel Cream', 'moisturizer'],
    ['Acne Spot Gel', 'spot'],
    ['Micellar Water', 'remover'],
    ['Eye Serum', 'eye'],
  ])('%s', (text, id) => expect(classify(text)?.id).toBe(id));

  it('tidak menebak bila tidak ada petunjuk', () => expect(classify('GLOW BRAND 100 ml')).toBeNull());

  it('mengikuti petunjuk waktu di kemasan', () => {
    expect(whenFor('Night Cream', classify('Night Cream'))).toEqual({ am: false, pm: true });
    expect(whenFor('Sunscreen', classify('Sunscreen'))).toEqual({ am: true, pm: false });
  });

  it('menebak nama dari baris yang terbaca', () => expect(guessName('~| ..\nPORE MINIMIZING\nTONER\n1 |')).toBe('PORE MINIMIZING TONER'));

  it('menyelipkan produk baru sesuai urutan tanpa menggandakan', () => {
    const old = [{ id: 'a', title: 'Cleanser', note: '' }, { id: 'b', title: 'Sunscreen', note: '' }];
    const out = mergeSteps(old, [{ name: 'Toner', type: 'toner', am: true, pm: true }, { name: 'cleanser', type: 'cleanser', am: true, pm: true }]);
    expect(out.map((s) => s.title)).toEqual(['Cleanser', 'Toner', 'Sunscreen']);
  });
});
