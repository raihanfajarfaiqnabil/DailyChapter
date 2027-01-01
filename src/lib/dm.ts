import { idToken } from './cloud';
import { isNative } from './native';

const API = isNative ? 'https://dailychapter.vercel.app/api/dm' : '/api/dm';

export interface ChatRow { peer: string; name: string; last: string; at: number; unread: number }
export interface Dm { id: string; mine: boolean; text: string; at: number }

const call = async <T,>(body: object): Promise<T> => {
  const token = await idToken();
  if (!token) throw new Error('Masuk dulu untuk berkirim pesan.');
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'Pesan belum bisa dihubungi.');
  return json as T;
};

export const listChats = () => call<{ chats: ChatRow[] }>({ op: 'list' });
export const openChat = (peer: string) => call<{ messages: Dm[]; name: string; blocked: boolean }>({ op: 'open', peer });
export const sendDm = (peer: string, text: string, name: string, peerName: string) => call<{ message: Dm }>({ op: 'send', peer, text, name, peerName });
export const blockPeer = (peer: string, on: boolean) => call<{ blocked: boolean }>({ op: 'block', peer, on });
