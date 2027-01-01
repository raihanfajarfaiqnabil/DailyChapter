/** Tautan masuk: undangan (?ajak=KODE, dailychapter://ajak/KODE) dan unggahan (#/post/ID). */
import { App } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { isNative } from './native';

export const SITE = 'https://dailychapter.vercel.app';
const PENDING = 'dailychapter:ajak';
const CHECKED = 'dailychapter:ajak-cek';

export const postLink = (id: string) => `${SITE}/#/post/${id}`;
export const inviteLink = (code: string) => `${SITE}/unduh/?ajak=${code}`;

export const parseLink = (url: string): { ajak?: string; post?: string } => {
  const ajak = /(?:[?&]ajak=|dailychapter:\/\/ajak\/|DC-AJAK-)([0-9A-Fa-f]{8})(?![0-9A-Za-z])/.exec(url)?.[1]?.toUpperCase();
  const post = /(?:#\/post\/|dailychapter:\/\/post\/)([\w-]{1,40})/.exec(url)?.[1];
  return { ...(ajak && { ajak }), ...(post && { post }) };
};

export const pendingCode = () => localStorage.getItem(PENDING) ?? '';
export const setPendingCode = (code: string) => (code ? localStorage.setItem(PENDING, code) : localStorage.removeItem(PENDING));

const follow = (url: string) => {
  const { ajak, post } = parseLink(url);
  if (ajak) setPendingCode(ajak);
  if (post) location.hash = `#/post/${post}`;
};

export const startLinks = () => {
  const { ajak } = parseLink(location.search);
  if (ajak) {
    setPendingCode(ajak);
    history.replaceState(null, '', location.pathname + location.hash);
  }
  if (!isNative) return;
  void App.addListener('appUrlOpen', ({ url }) => follow(url));
  void App.getLaunchUrl().then((x) => x?.url && follow(x.url));
  // Halaman unduh menyalin kode; dibaca sekali saat aplikasi pertama dibuka.
  if (!localStorage.getItem(CHECKED)) {
    localStorage.setItem(CHECKED, '1');
    void Clipboard.read().then(({ value }) => {
      const code = /^DC-AJAK-[0-9A-F]{8}$/.test(value.trim()) && parseLink(value).ajak;
      if (code && !pendingCode()) setPendingCode(code);
    }).catch(() => {});
  }
};
