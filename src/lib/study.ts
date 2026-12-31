import { Blocker } from './block';
import { isNative } from './native';
import { schoolItems } from './school';
import type { Data } from './types';

/** Aplikasi yang diizinkan dan sesi mendadak: hanya milik perangkat ini. */
const KEY = 'dailychapter:belajar';
export interface Study { allow: string[]; until: number }

export const loadStudy = (): Study => {
  try {
    return { allow: [], until: 0, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { allow: [], until: 0 };
  }
};
export const saveStudyLocal = (s: Study) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch { /* penyimpanan tidak tersedia */ }
};

/** Beri tahu layanan blokir Android kapan jam belajar. */
export const syncStudy = (data: Data) => {
  if (!isNative) return;
  const sessions = schoolItems(data, 'study').map(([, x]) => ({ days: x.days, from: x.time, to: x.end }));
  void Blocker.saveStudy({ study: JSON.stringify({ ...loadStudy(), sessions }) }).catch(() => {});
};
