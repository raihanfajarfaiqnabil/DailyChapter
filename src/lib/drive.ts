import { useSyncExternalStore } from 'react';
import { getData, parseData, restore, subscribe } from './store';
import type { Data } from './types';

/**
 * Cadangan ke folder tersembunyi aplikasi di Google Drive milik pengguna (appDataFolder).
 * Terpisah dari Firebase, jadi tetap ada bila data di sana hilang.
 */
const STATE = 'dailychapter:drive';
const NAME = 'dailychapter.json';
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

interface State {
  /** off = belum terhubung; pilih = ada cadangan lama, tunggu keputusan; on = cadangan otomatis. */
  mode: 'off' | 'pilih' | 'on';
  token?: string;
  expires?: number;
  saved?: number; // waktu cadangan terakhir di Drive
  error?: string;
}

const read = (): State => {
  try {
    return JSON.parse(localStorage.getItem(STATE) ?? 'null') ?? { mode: 'off' };
  } catch {
    return { mode: 'off' };
  }
};
let state = read();
const listeners = new Set<() => void>();
const patch = (p: Partial<State>) => {
  state = { ...state, ...p };
  localStorage.setItem(STATE, JSON.stringify(state));
  listeners.forEach((l) => l());
};
export const useDrive = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => state);

/** Data kosong tidak boleh menimpa cadangan, mis. di HP baru atau setelah menghapus semua data. */
export const hasContent = (d: Data) =>
  d.habits.length > 0 || [d.logs, d.money, d.tasks, d.school, d.ibadah, d.stops, d.notes, d.sleep].some((m) => m && Object.keys(m).length > 0);

const cloud = () => import('./cloud');
const fresh = () => !!state.token && (state.expires ?? 0) > Date.now();
const keep = (token: string) => patch({ token, expires: Date.now() + 55 * 60_000, error: undefined });

const token = async () => {
  if (fresh()) return state.token!;
  const next = await (await cloud()).renewDriveToken().catch(() => null);
  if (!next) throw new Error('Sambungan Drive berakhir. Ketuk Sambungkan lagi.');
  keep(next);
  return next;
};

const call = async (url: string, init: RequestInit = {}) => {
  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${await token()}` } });
  if (res.ok) return res;
  if (res.status === 401) patch({ token: undefined, expires: 0 });
  const text = await res.text();
  throw new Error(
    /accessNotConfigured|has not been used|is disabled/i.test(text) ? 'Google Drive API belum diaktifkan untuk aplikasi ini.'
      : res.status === 401 ? 'Sambungan Drive berakhir. Ketuk Sambungkan lagi.'
      : res.status === 403 ? 'Izin Drive belum diberikan. Sambungkan lagi dan centang aksesnya.'
      : `Drive menolak permintaan (${res.status}).`,
  );
};

const find = async (): Promise<{ id: string; modifiedTime: string } | undefined> => {
  const q = encodeURIComponent(`name='${NAME}'`);
  const res = await call(`${API}?spaces=appDataFolder&q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)`);
  return (await res.json()).files?.[0];
};

let sent = '';
export const backupNow = async () => {
  const data = getData();
  if (!hasContent(data)) throw new Error('Belum ada catatan untuk dicadangkan.');
  const body = JSON.stringify(data);
  const file = await find();
  if (file) {
    await call(`${UPLOAD}/${file.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
  } else {
    const boundary = 'dailychapter';
    const meta = JSON.stringify({ name: NAME, parents: ['appDataFolder'] });
    await call(`${UPLOAD}?uploadType=multipart`, {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`,
    });
  }
  sent = body;
  patch({ mode: 'on', saved: Date.now(), error: undefined });
};

export const restoreDrive = async () => {
  const file = await find();
  if (!file) throw new Error('Belum ada cadangan di Drive.');
  const data = parseData(await (await call(`${API}/${file.id}?alt=media`)).text());
  restore({ ...data, theme: getData().theme });
  patch({ mode: 'on', saved: Date.parse(file.modifiedTime), error: undefined });
};

/** Sambungkan. Bila sudah ada cadangan, jangan menimpanya sebelum pengguna memilih. */
export const connectDrive = async () => {
  keep(await (await cloud()).driveToken());
  const file = await find();
  if (file) patch({ mode: 'pilih', saved: Date.parse(file.modifiedTime) });
  else {
    patch({ mode: 'on', saved: undefined });
    if (hasContent(getData())) await backupNow();
  }
};

export const disconnectDrive = async (revoke = false) => {
  clearTimeout(timer);
  if (revoke && state.token)
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(state.token)}`, { method: 'POST' }).catch(() => {});
  sent = '';
  patch({ mode: 'off', token: undefined, expires: undefined, saved: undefined, error: undefined });
};

let timer: ReturnType<typeof setTimeout> | undefined;
const auto = () => {
  clearTimeout(timer);
  if (state.mode !== 'on') return;
  timer = setTimeout(() => {
    const data = getData();
    if (state.mode !== 'on' || !hasContent(data) || JSON.stringify(data) === sent) return;
    void backupNow().catch((e: Error) => patch({ error: e.message }));
  }, 8_000);
};

/** Cadangan otomatis beberapa detik setelah catatan berubah. */
export const startDriveBackup = () => {
  const off = subscribe(auto);
  document.addEventListener('visibilitychange', auto);
  auto();
  return () => {
    off();
    document.removeEventListener('visibilitychange', auto);
  };
};
