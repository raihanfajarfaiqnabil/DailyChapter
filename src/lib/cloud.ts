import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { getDatabase, onValue, ref, remove, runTransaction, set } from 'firebase/database';
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging';
import { firebaseConfig, vapidKey } from '../firebase-config';
import type { Remote } from './sync';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const userPath = (uid: string) => `dailychapter/users/${uid}`;

export const watchUser = (cb: (u: { uid: string; email: string } | null) => void) =>
  onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, email: u.email ?? '' }));

export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);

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
