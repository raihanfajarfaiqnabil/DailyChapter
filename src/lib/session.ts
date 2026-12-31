import { deriveKey, open as openSealed, PRIVATE_KEY, readLocal, seal, writeLocal } from './private';
import { clearPmo } from './pmo';
import { useSyncExternalStore } from 'react';
import { toKey, weekStart } from './date';
import { activeTitle, earnedPoints, weekPoints, monthPoints } from './rewards';
import { empty, getData, parseData, restore, setName, subscribe, update } from './store';
import { startSync, type SyncStatus } from './sync';

const OWNER = 'dailychapter:owner';
const PUSH = 'dailychapter:push';
const CLOUD = 'dailychapter:cloud';
export const cloudEnabled = () => localStorage.getItem(CLOUD) !== '0';

interface Session {
  ready: boolean;
  user: import('./cloud').User | null;
  status: SyncStatus;
  token: string | null;
  message: string;
}

let session: Session = { ready: false, user: null, status: 'syncing', token: localStorage.getItem(PUSH), message: '' };
const listeners = new Set<() => void>();
const patch = (p: Partial<Session>) => {
  session = { ...session, ...p };
  listeners.forEach((l) => l());
};
export const useSession = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => session,
  );

type Cloud = typeof import('./cloud');
let cloud: Cloud | undefined;
let loading: Promise<void> | undefined;
let stop: (() => void) | undefined;

const BACKUP = 'dailychapter:backup';
const dailyBackup = async (uid: string) => {
  const mark = `${uid}|${toKey(new Date())}`;
  const data = getData();
  if (!data.habits.length || localStorage.getItem(BACKUP) === mark) return;
  localStorage.setItem(BACKUP, mark);
  try {
    await cloud!.saveBackup(uid, toKey(new Date()), JSON.stringify(data));
  } catch {
    localStorage.removeItem(BACKUP); // coba lagi pada sinkronisasi berikutnya
  }
};

let sealedFor = '';
/** Unggah catatan pribadi bila ada perubahan. */
const syncPrivate = async () => {
  const key = localStorage.getItem(PRIVATE_KEY);
  if (!key || !cloud || !session.user || !cloudEnabled()) return;
  const uid = session.user.uid;
  const bundle = readLocal();
  const mark = `${uid}|${JSON.stringify(bundle)}`;
  if (mark === sealedFor) return;
  try {
    await cloud.writePrivate(uid, await seal(bundle, key));
    sealedFor = mark;
  } catch { /* dicoba lagi nanti */ }
};
setInterval(() => void syncPrivate(), 60_000);
document.addEventListener('visibilitychange', () => void syncPrivate());

/** Sandi pertama membuat cadangan; di perangkat lain sandi yang sama memulihkannya. */
export const unlockPrivate = async (password: string): Promise<'baru' | 'pulih' | 'salah' | 'gagal'> => {
  if (!cloud || !session.user) return 'gagal';
  try {
    const uid = session.user.uid;
    const key = await deriveKey(password, uid);
    const sealed = await cloud.readPrivate(uid);
    if (sealed) {
      let bundle;
      try {
        bundle = await openSealed(sealed, key);
      } catch {
        return 'salah';
      }
      writeLocal(bundle);
    }
    localStorage.setItem(PRIVATE_KEY, key);
    sealedFor = '';
    await syncPrivate();
    return sealed ? 'pulih' : 'baru';
  } catch {
    return 'gagal';
  }
};

export const removePrivateBackup = () =>
  attempt(async (c) => {
    if (session.user) await c.removePrivate(session.user.uid);
    localStorage.removeItem(PRIVATE_KEY);
  });

export const setCloud = async (on: boolean, wipe = false) => {
  localStorage.setItem(CLOUD, on ? '1' : '0');
  if (!on) {
    stop?.();
    stop = undefined;
    if (wipe && session.user) await attempt((c) => c.wipeCloud(session.user!.uid));
  }
  location.reload(); // memulai ulang sinkronisasi sesuai pilihan
};

/** Firebase dimuat hanya bila dibutuhkan. */
export const loadCloud = () =>
  (loading ??= import('./cloud')
    .then((c) => {
      cloud = c;
      c.watchUser((user) => {
        stop?.();
        stop = undefined;
        if (user) {
          const owner = localStorage.getItem(OWNER);
          if (owner && owner !== user.uid) {
            // Jangan pernah mencampur data dua akun.
            if (!confirm('Perangkat ini berisi data akun lain. Ganti dengan data akun yang baru masuk?')) return void c.logout();
            update((d) => ({ ...empty(), theme: d.theme }));
            clearPmo();
            localStorage.removeItem(PUSH);
            patch({ token: null });
          }
          localStorage.setItem(OWNER, user.uid);
          if (!getData().name && user.name) setName(user.name.slice(0, 30));
          if (!cloudEnabled()) void publishScore().catch(() => {});
          else stop = startSync(c.userRemote(user.uid), { get: getData, set: (d) => update(() => d), subscribe }, parseData, (status) => {
            patch({ status });
            if (status === 'synced') {
              void dailyBackup(user.uid);
              void syncPrivate();
              void publishScore().catch(() => {});
            }
          });
        }
        patch({ ready: true, user });
      });
    })
    .catch(() => {
      loading = undefined;
      patch({ message: 'Layanan cloud gagal dimuat. Periksa koneksi lalu buka halaman ini lagi.' });
    }));

export const resumeSession = () => {
  if (localStorage.getItem(OWNER)) void loadCloud();
};

const ERRORS: Record<string, string> = {
  'auth/unauthorized-domain': 'Domain ini belum diizinkan di Firebase Authentication.',
  'auth/operation-not-allowed': 'Cara masuk ini belum diaktifkan di Firebase Console.',
  'auth/configuration-not-found': 'Authentication belum diaktifkan di Firebase Console.',
  'auth/popup-blocked': 'Jendela masuk diblokir peramban. Izinkan pop-up lalu coba lagi.',
  'auth/invalid-credential': 'Email atau kata sandi salah.',
  'auth/invalid-email': 'Format email tidak benar.',
  'auth/email-already-in-use': 'Email ini sudah terdaftar. Pilih Masuk.',
  'auth/weak-password': 'Kata sandi terlalu lemah. Pakai minimal 8 karakter.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
};

export const clearMessage = () => patch({ message: '' });

/** Menjalankan aksi akun; mengembalikan true bila berhasil. */
const attempt = async (action: (c: Cloud) => Promise<unknown>) => {
  patch({ message: '' });
  try {
    await loadCloud();
    if (!cloud) return false;
    await action(cloud);
    return true;
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request')
      patch({ message: ERRORS[code] ?? 'Belum berhasil. Periksa koneksi lalu coba lagi.' });
    return false;
  }
};

// Google tidak lewat attempt: pop-up harus dibuka langsung dari ketukan.
export const login = () => (cloud ? attempt((c) => c.login()) : Promise.resolve(false));
export const loginEmail = (email: string, password: string) => attempt((c) => c.loginEmail(email, password));
export const register = (name: string, email: string, password: string) =>
  attempt(async (c) => {
    setName(name);
    await c.register(name, email, password);
  });
export const resetPassword = (email: string) => attempt((c) => c.resetPassword(email));

export const deleteAccount = async () => {
  if (!cloud?.recentlySignedIn()) {
    patch({ message: 'Demi keamanan, keluar lalu masuk lagi sebelum menghapus akun.' });
    return false;
  }
  stop?.(); // jangan sampai sinkronisasi menulis ulang data yang dihapus
  stop = undefined;
  const ok = await attempt((c) => c.deleteAccount());
  if (ok) {
    localStorage.removeItem(OWNER);
    localStorage.removeItem(PUSH);
    localStorage.removeItem('dailychapter:board');
    update((d) => ({ ...empty(), theme: d.theme }));
            clearPmo();
    patch({ token: null });
  }
  return ok;
};

export const enableNotifications = async () => {
  patch({ message: '' });
  // Harus langsung dari ketukan pengguna, sebelum await lain.
  if ((await Notification.requestPermission()) !== 'granted') return patch({ message: 'Izin notifikasi belum diberikan. Ubah di pengaturan peramban.' });
  try {
    const token = await cloud!.registerPush(session.user!.uid);
    localStorage.setItem(PUSH, token);
    patch({ token });
  } catch {
    patch({ message: 'Perangkat ini belum bisa didaftarkan untuk notifikasi.' });
  }
};

export const disableNotifications = async () => {
  const { user, token } = session;
  if (!user || !token) return;
  try {
    await cloud!.unregisterPush(user.uid, token);
    localStorage.removeItem(PUSH);
    patch({ token: null, message: '' });
  } catch {
    patch({ message: 'Notifikasi belum bisa dimatikan. Coba lagi saat tersambung.' });
  }
};

export const logout = async () => {
  await disableNotifications();
  await cloud!.logout();
  localStorage.removeItem('dailychapter:board');
};

export const listBackups = async () => (session.user && cloud ? cloud.listBackups(session.user.uid) : []);

export const restoreBackup = (date: string) =>
  attempt(async (c) => {
    const next = parseData(await c.readBackup(session.user!.uid, date));
    restore({ ...next, theme: getData().theme });
  });


const BOARD = 'dailychapter:board';
export const joinedBoard = () => localStorage.getItem(BOARD) === '1';

/** Kirim skor bila pengguna memilih ikut peringkat. Hanya nama, gelar, dan poin. */
export const publishScore = async () => {
  if (!joinedBoard() || !session.user || !cloud) return;
  const data = getData();
  const today = toKey(new Date());
  await cloud.publishScore(session.user.uid, {
    name: (data.name || 'Tanpa nama').slice(0, 30), title: activeTitle(data, today),
    points: earnedPoints(data), week: weekStart(today), weekPoints: weekPoints(data, today),
    month: today.slice(0, 7), monthPoints: monthPoints(data, today),
  });
};

export const setBoard = (join: boolean) =>
  attempt(async (c) => {
    if (join) localStorage.setItem(BOARD, '1');
    else localStorage.removeItem(BOARD);
    if (join) await publishScore();
    else await c.removeScore(session.user!.uid);
  });

export const readScores = async () => {
  await loadCloud();
  return cloud ? cloud.readScores() : {};
};
