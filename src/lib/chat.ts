import { isNative } from './native';
import { idToken } from './cloud';

export interface Message { role: 'user' | 'ai'; text: string; cached?: boolean }
const API = isNative ? 'https://dailychapter.vercel.app/api/ai' : '/api/ai';

export const askAi = async (messages: Message[], mode = 'umum', context = ''): Promise<Message> => {
  const token = await idToken();
  if (!token) throw new Error('Masuk dulu untuk memakai AI.');
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ mode, context, messages: messages.slice(-9).map(({ role, text }) => ({ role, text })) }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || typeof json.text !== 'string') throw new Error(json.error ?? 'AI belum bisa dihubungi.');
  return { role: 'ai', text: json.text, cached: !!json.cached };
};
