import type { Message } from './chat';

export interface Chat { id: string; title: string; pinned?: boolean; archived?: boolean; at: number; messages: Message[] }
const KEY = 'dailychapter:ai-chats';
const OLD = 'dailychapter:ai';

export const newChat = (): Chat => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: '', at: Date.now(), messages: [] });
export const titleOf = (c: Chat) => c.title || c.messages.find((m) => m.role === 'user')?.text.slice(0, 40) || 'Obrolan baru';

export const loadChats = (): Chat[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved)) return saved;
    const old = JSON.parse(localStorage.getItem(OLD) ?? '[]');
    return old.length ? [{ ...newChat(), messages: old }] : [];
  } catch {
    return [];
  }
};

/** Disematkan dulu, lalu yang terbaru; bisa dicari di judul dan isi. */
export const listChats = (chats: Chat[], query = '', archived = false) => {
  const q = query.trim().toLowerCase();
  return chats
    .filter((c) => !!c.archived === archived && (!q || titleOf(c).toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q))))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at - a.at);
};

export const saveChats = (chats: Chat[]) => {
  localStorage.removeItem(OLD);
  localStorage.setItem(KEY, JSON.stringify(listChats(chats).concat(listChats(chats, '', true)).slice(0, 50).map((c) => ({ ...c, messages: c.messages.slice(-40) }))));
};
