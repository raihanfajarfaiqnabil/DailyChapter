import { isNative } from './native';
import { idToken } from './cloud';
import type { Action } from './actions';

export interface Message { role: 'user' | 'ai'; text: string; cached?: boolean; actions?: Action[]; saved?: boolean; photo?: boolean }
export interface Image { mime: string; data: string }
export interface Extra { mode: string; context: string; topic: string; deep: boolean; prefs: object; images?: Image[] }
const API = isNative ? 'https://dailychapter.vercel.app/api/ai' : '/api/ai';

export const askAi = async (messages: Message[], extra: Extra): Promise<Message> => {
  const token = await idToken();
  if (!token) throw new Error('Masuk dulu untuk memakai AI.');
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...extra, messages: messages.slice(-9).map(({ role, text }) => ({ role, text })) }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || typeof json.text !== 'string') throw new Error(json.error ?? 'AI belum bisa dihubungi.');
  const { parseActions } = await import('./actions');
  return { role: 'ai', text: json.text, cached: !!json.cached, actions: parseActions(json.actions) };
};
