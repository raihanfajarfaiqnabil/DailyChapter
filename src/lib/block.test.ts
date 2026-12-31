import { describe, expect, it } from 'vitest';
import { readConfig, toDomain } from './block';

describe('blokir', () => {
  it('merapikan alamat situs', () => {
    expect(['https://www.Instagram.com/abc?x=1', 'tiktok.com', 'm.youtube.com/feed'].map(toDomain)).toEqual(['instagram.com', 'tiktok.com', 'm.youtube.com']);
    expect(['', 'resep nasi', 'instagram'].map(toDomain)).toEqual([null, null, null]);
  });
  it('setelan rusak dianggap kosong', () => {
    expect(readConfig('x').on).toBe(false);
  });
});
