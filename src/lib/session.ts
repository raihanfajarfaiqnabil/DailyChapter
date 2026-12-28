import { useSyncExternalStore } from 'react';
import { empty, getData, parseData, subscribe, update } from './store';
import { startSync, type SyncStatus } from './sync';

const OWNER = 'dailychapter:owner';
const PUSH = 'dailychapter:push';

interface Session {
  ready: boolean;
  user: { uid: string; email: string } | null;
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
            localStorage.removeItem(PUSH);
            patch({ token: null });
          }
          localStorage.setItem(OWNER, user.uid);
          stop = startSync(c.userRemote(user.uid), { get: getData, set: (d) => update(() => d), subscribe }, parseData, (status) => patch({ status }));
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

export const login = async () => {
  patch({ message: '' });
  try {
    await cloud!.login();
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    patch({
      message:
        code === 'auth/unauthorized-domain' ? 'Domain ini belum diizinkan di Firebase Authentication.'
          : code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found' ? 'Login Google belum diaktifkan di Firebase Console.'
          : code === 'auth/popup-blocked' ? 'Jendela masuk diblokir peramban. Izinkan pop-up lalu coba lagi.'
          : 'Gagal masuk. Periksa koneksi lalu coba lagi.',
    });
  }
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
};
