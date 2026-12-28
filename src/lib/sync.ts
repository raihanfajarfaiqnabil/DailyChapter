import { fingerprint, mergeData } from './merge';
import type { Data } from './types';

export interface Remote {
  subscribe(onValue: (json: string | null) => void, onError: (e: Error) => void): () => void;
  /** Baca-ubah-tulis atomik. */
  transact(fn: (json: string | null) => string): Promise<void>;
}

export interface Local {
  get(): Data;
  set(d: Data): void;
  subscribe(listener: () => void): () => void;
}

export type SyncStatus = 'syncing' | 'synced' | 'error';

export const startSync = (
  remote: Remote,
  local: Local,
  parse: (json: string) => Data,
  onStatus: (s: SyncStatus) => void,
  delay = 500,
) => {
  let known: string | null = null; // sidik jari isi cloud terakhir
  let loaded = false;
  let busy = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const adopt = (incoming: Data) => {
    const merged = mergeData(local.get(), incoming);
    if (fingerprint(merged) !== fingerprint(local.get())) local.set(merged);
  };

  const schedule = () => {
    if (stopped || !loaded || fingerprint(local.get()) === known) return;
    onStatus('syncing');
    clearTimeout(timer);
    timer = setTimeout(push, delay);
  };

  const push = async () => {
    if (busy || stopped) return;
    busy = true;
    try {
      let written: Data | undefined;
      await remote.transact((json) => {
        written = json ? mergeData(local.get(), parse(json)) : local.get();
        return JSON.stringify({ ...written, theme: 'system' });
      });
      if (stopped || !written) return;
      known = fingerprint(written);
      adopt(written);
      onStatus('synced');
      busy = false;
      schedule();
    } catch {
      if (!stopped) onStatus('error');
    } finally {
      busy = false;
    }
  };

  onStatus('syncing');
  const offRemote = remote.subscribe(
    (json) => {
      if (stopped) return;
      try {
        const incoming = json ? parse(json) : null;
        known = incoming ? fingerprint(incoming) : null;
        loaded = true;
        if (incoming) adopt(incoming);
        if (fingerprint(local.get()) === known) onStatus('synced');
        else schedule();
      } catch {
        // Data cloud tidak terbaca: jangan ditimpa.
        loaded = false;
        onStatus('error');
      }
    },
    () => onStatus('error'),
  );
  const offLocal = local.subscribe(schedule);

  return () => {
    stopped = true;
    clearTimeout(timer);
    offRemote();
    offLocal();
  };
};
