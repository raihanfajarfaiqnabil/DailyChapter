import { expect, it } from 'vitest';
// @ts-expect-error modul server tanpa tipe
import { persona } from '../../api/ai.js';
import { listChats, newChat, titleOf } from './chats';

it('mengurutkan sematan, memisahkan arsip, dan mencari isi obrolan', () => {
  const chat = (id: string, at: number, extra = {}) => ({ ...newChat(), id, at, messages: [{ role: 'user' as const, text: `soal ${id}` }], ...extra });
  const all = [chat('a', 1, { pinned: true }), chat('b', 3), chat('c', 2, { archived: true })];
  expect(listChats(all).map((c) => c.id)).toEqual(['a', 'b']);
  expect(listChats(all, '', true).map((c) => c.id)).toEqual(['c']);
  expect(listChats(all, 'SOAL B').map((c) => c.id)).toEqual(['b']);
  expect(titleOf(all[1])).toBe('soal b');
});

it('hanya memakai preferensi yang dikenal', () => {
  expect(persona({ style: 'constructor', warmth: 9, emoji: 1 })).toBe('');
  expect(persona({ style: 'sinis', emoji: 0, memory: ['Kuliah semester 3'] })).toMatch(/sinis[\s\S]*emoji[\s\S]*semester 3/);
});
