import { SocialLogin } from '@capgo/capacitor-social-login';
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, deleteUser, getAuth, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, browserPopupRedirectResolver, inMemoryPersistence,
} from 'firebase/auth';
import { get, getDatabase, onValue, ref, remove, runTransaction, set } from 'firebase/database';
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging';
import { firebaseConfig, googleWebClientId, vapidKey } from '../firebase-config';
import { isNative } from './native';
import type { Remote } from './sync';

const app = initializeApp(firebaseConfig);
// Di WebView Android, getAuth memuat iframe yang bisa menggantung.
const auth = isNative ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
export const db = getDatabase(app);
export const idToken = async () => (await auth.currentUser?.getIdToken()) ?? null;
export const uidNow = () => auth.currentUser?.uid ?? null;

const userPath = (uid: string) => `dailychapter/users/${uid}`;

export interface User {
  uid: string;
  email: string;
  photo: string;
  name: string;
  password: boolean;
  google: boolean;
}

export const watchUser = (cb: (u: User | null) => void) =>
  onAuthStateChanged(auth, (u) =>
    cb(u && {
      uid: u.uid, email: u.email ?? '', photo: u.photoURL ?? '', name: u.displayName ?? '',
      password: u.providerData.some((p) => p.providerId === 'password'),
      google: u.providerData.some((p) => p.providerId === 'google.com'),
    }));

auth.languageCode = 'id';

export const loginEmail = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);

export const register = async (name: string, email: string, password: string) => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  // Akun sudah jadi; kegagalan langkah tambahan tidak boleh tampak sebagai gagal daftar.
  await Promise.allSettled([updateProfile(user, { displayName: name }), sendEmailVerification(user)]);
};

export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);

/** Firebase hanya mengizinkan hapus akun tak lama setelah masuk. */
export const recentlySignedIn = () =>
  Date.now() - Date.parse(auth.currentUser?.metadata.lastSignInTime ?? '') < 4 * 60_000;

export const deleteAccount = async () => {
  const user = auth.currentUser!;
  await remove(ref(db, `dailychapter/leaderboard/${user.uid}`));
  await remove(ref(db, userPath(user.uid)));
  await deleteUser(user);
};

let googleReady: Promise<void> | undefined;
const google = () => (googleReady ??= SocialLogin.initialize({ google: { webClientId: googleWebClientId } }));

/** Di APK popup tidak bisa dipakai: akun dipilih lewat lembar Google milik Android. */
export const login = async () => {
  if (!isNative) {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return signInWithPopup(auth, provider);
  }
  await google();
  const { result } = await SocialLogin.login({ provider: 'google', options: {} });
  if (result.responseType !== 'online' || !result.idToken) throw new Error('Token Google tidak diterima');
  return signInWithCredential(auth, GoogleAuthProvider.credential(result.idToken));
};

export const logout = async () => {
  // Agar pemilih akun muncul lagi saat masuk berikutnya.
  if (isNative) await google().then(() => SocialLogin.logout({ provider: 'google' })).catch(() => {});
  await signOut(auth);
};

/** Data disimpan sebagai satu string JSON: RTDB membuang array dan objek kosong. */
export const userRemote = (uid: string): Remote => {
  const node = ref(db, `${userPath(uid)}/data`);
  return {
    subscribe: (cb, onError) => onValue(node, (s) => cb(s.val()), onError),
    transact: async (fn) => {
      let failure: unknown;
      const result = await runTransaction(
        node,
        (current: string | null) => {
          try {
            return fn(current);
          } catch (e) {
            failure = e;
            return undefined; // batalkan
          }
        },
        { applyLocally: false },
      );
      if (!result.committed) throw failure ?? new Error('Transaksi dibatalkan');
    },
  };
};

export const registerPush = async (uid: string) => {
  if (!(await isSupported())) throw new Error('unsupported');
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration });
  await set(ref(db, `${userPath(uid)}/push/${token}`), { updatedAt: Date.now() });
  return token;
};

export const unregisterPush = async (uid: string, token: string) => {
  await remove(ref(db, `${userPath(uid)}/push/${token}`));
  if (await isSupported()) await deleteToken(getMessaging(app));
};

/** Cadangan harian; tujuh hari terakhir disimpan. */
export const saveBackup = async (uid: string, date: string, json: string) => {
  await set(ref(db, `${userPath(uid)}/backups/${date}`), json);
  const dates = await listBackups(uid);
  await Promise.all(dates.slice(7).map((d) => remove(ref(db, `${userPath(uid)}/backups/${d}`))));
};

export const listBackups = async (uid: string) =>
  Object.keys((await get(ref(db, `${userPath(uid)}/backups`))).val() ?? {}).sort().reverse();

export const readBackup = async (uid: string, date: string): Promise<string> =>
  (await get(ref(db, `${userPath(uid)}/backups/${date}`))).val();


const BOARD = 'dailychapter/leaderboard';

export interface Score {
  name: string;
  title: string;
  points: number;
  month?: string;
  monthPoints?: number;
  week: string;
  weekPoints: number;
}

export const publishScore = (uid: string, score: Score) => set(ref(db, `${BOARD}/${uid}`), score);
export const removeScore = (uid: string) => remove(ref(db, `${BOARD}/${uid}`));
export const readScores = async (): Promise<Record<string, Score>> => (await get(ref(db, BOARD))).val() ?? {};

/** Hapus salinan catatan di cloud tanpa menghapus akun. */
export const wipeCloud = (uid: string) => Promise.all(['data', 'backups', 'private'].map((p) => remove(ref(db, `${userPath(uid)}/${p}`))));

/** Keluar dan minta Google melupakan akun yang dipilih. */
export const forgetGoogle = async () => {
  if (isNative) await google().then(() => SocialLogin.logout({ provider: 'google' })).catch(() => {});
  await signOut(auth);
};

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
let driveAuth: ReturnType<typeof initializeAuth> | undefined;

/**
 * Token akses Drive. Di web memakai sesi Firebase terpisah di memori, supaya menghubungkan Drive
 * tidak mengganti akun aplikasi. Harus dipanggil langsung dari ketukan (pop-up).
 */
export const driveToken = async (): Promise<string> => {
  if (!isNative) {
    driveAuth ??= initializeAuth(initializeApp(firebaseConfig, 'drive'), { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
    const provider = new GoogleAuthProvider();
    provider.addScope(DRIVE_SCOPE);
    const token = GoogleAuthProvider.credentialFromResult(await signInWithPopup(driveAuth, provider))?.accessToken;
    await signOut(driveAuth);
    if (!token) throw new Error('Token Drive tidak diterima');
    return token;
  }
  await google();
  const { result } = await SocialLogin.login({ provider: 'google', options: { scopes: [DRIVE_SCOPE] } });
  const token = result.responseType === 'online' ? result.accessToken?.token : undefined;
  if (!token) throw new Error('Token Drive tidak diterima');
  return token;
};

/** Di Android token bisa diperbarui tanpa memilih akun lagi. */
export const renewDriveToken = async (): Promise<string | null> => {
  if (!isNative) return null;
  await google();
  await SocialLogin.refresh({ provider: 'google', options: { scopes: [DRIVE_SCOPE] } } as never);
  return (await SocialLogin.getAuthorizationCode({ provider: 'google' })).accessToken ?? null;
};
