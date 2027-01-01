import { describe, expect, it } from 'vitest';
import { arrange, episodes, search } from './feed';

const p = (id: string, extra = {}) => ({ id, uid: 'u', name: 'a', caption: 'x', category: 'English', kind: 'text' as const, at: Number(id), ...extra });

describe('susunan sosmed', () => {
  const posts = [p('1', { boostUntil: 100, series: 'Drama', episode: 2 }), p('2', { category: 'Drama' }), p('3', { series: 'drama', episode: 1 }), p('4', { uid: 'blok' })];
  it('mendahulukan promosi, menyaring kategori dan akun yang disembunyikan', () => {
    expect(arrange(posts, '', ['blok'], 50).map((x) => x.id)).toEqual(['1', '3', '2']);
    expect(arrange(posts, 'Drama', [], 50).map((x) => x.id)).toEqual(['2']);
  });
  it('mencari semua kata di isi, seri, dan kategori', () => {
    expect(search(posts, 'drama english').map((x) => x.id)).toEqual(['1', '3']);
    expect(search(posts, '  ')).toHaveLength(4);
  });
  it('mengurutkan episode satu seri', () => {
    expect(episodes(posts, 'u', 'Drama').map((x) => x.id)).toEqual(['3', '1']);
  });
});
