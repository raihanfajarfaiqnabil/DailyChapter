import { idToken } from './cloud';
import { pendingCode, setPendingCode } from './links';
import { isNative } from './native';
import { claimMission } from './store';

const API = isNative ? 'https://dailychapter.vercel.app/api/invite' : '/api/invite';
export const INVITER_POINTS = 100;
export const FRIEND_POINTS = 50;

export interface InviteStatus { code: string; count: number; used: boolean; canUse: boolean }

const call = async <T,>(body: object): Promise<T> => {
  const token = await idToken();
  if (!token) throw new Error('Masuk dulu.');
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error ?? 'Undangan belum bisa dihubungi.'), { status: res.status });
  return json as T;
};

/** Poin dicatat dengan kunci tetap, jadi aman dipanggil berulang. */
export const syncInvite = async () => {
  const status = await call<InviteStatus>({ op: 'status' });
  for (let i = 1; i <= status.count; i++) claimMission(`ajak:${i}`, INVITER_POINTS);
  if (status.used) claimMission('ajak:masuk', FRIEND_POINTS);
  return status;
};

export const useCode = async (code: string) => {
  await call({ op: 'claim', code });
  setPendingCode('');
  claimMission('ajak:masuk', FRIEND_POINTS);
};

/** Dipanggil setelah masuk. Mengembalikan pesan untuk ditampilkan, bila ada. */
export const redeemPending = async () => {
  const code = pendingCode();
  if (code) {
    try {
      await useCode(code);
      return `Kode undangan terpakai. Kamu dapat ${FRIEND_POINTS} poin.`;
    } catch (e) {
      const { status } = e as { status?: number };
      if (!status || status >= 500 || status === 401) return ''; // coba lagi nanti
      setPendingCode('');
      return (e as Error).message;
    }
  }
  return '';
};
