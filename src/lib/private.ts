/** Catatan pribadi dienkripsi di perangkat sebelum naik ke cloud; tanpa sandi pengguna isinya tidak terbaca. */
const KEYS = ['dailychapter:pmo', 'dailychapter:rokok', 'dailychapter:judol', 'dailychapter:tidur', 'dailychapter:belajar', 'dailychapter:accent'];
export const PRIVATE_KEY = 'dailychapter:kunci';
export type Bundle = Record<string, string>;

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export const deriveKey = async (password: string, uid: string) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new TextEncoder().encode(`dailychapter:${uid}`);
  return b64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310_000 }, base, 256)));
};

const aes = (key: string) => crypto.subtle.importKey('raw', bytes(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

export const seal = async (bundle: Bundle, key: string) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), new TextEncoder().encode(JSON.stringify(bundle)));
  return `${b64(iv)}.${b64(new Uint8Array(data))}`;
};

/** Gagal bila sandinya salah. */
export const open = async (sealed: string, key: string): Promise<Bundle> => {
  const [iv, data] = sealed.split('.');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, await aes(key), bytes(data));
  return JSON.parse(new TextDecoder().decode(plain));
};

export const readLocal = (): Bundle =>
  Object.fromEntries(KEYS.flatMap((k) => {
    const v = localStorage.getItem(k);
    return v === null ? [] : [[k, v]];
  }));

export const writeLocal = (bundle: Bundle) => {
  for (const k of KEYS) if (typeof bundle[k] === 'string') localStorage.setItem(k, bundle[k]);
};
