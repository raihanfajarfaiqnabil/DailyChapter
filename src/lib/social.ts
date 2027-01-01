import { get, limitToLast, orderByKey, push, query, ref, remove, set, update } from 'firebase/database';
import { db, uidNow } from './cloud';
import { safeUrl } from './media';

const ROOT = 'dailychapter/social';
import { CATEGORIES } from './feed';

export interface Post {
  id: string;
  uid: string;
  name: string;
  photo?: string;
  caption: string;
  category: string;
  media?: string;
  kind: 'text' | 'image' | 'video' | 'audio';
  music?: string;
  series?: string;
  episode?: number;
  at: number;
  boostUntil?: number;
  /** Unggahan ulang: id unggahan asli. */
  repost?: string;
}
export interface Comment { id: string; uid: string; name: string; text: string; at: number }
export interface Profile { name: string; bio: string; photo: string; cover: string }
export interface Feed {
  me: string | null;
  posts: Post[];
  likes: Record<string, Record<string, boolean>>;
  comments: Record<string, Comment[]>;
  profiles: Record<string, Profile>;
  /** Anggota komunitas per kategori. */
  members: Record<string, Record<string, boolean>>;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Database bisa ditulis siapa saja, jadi setiap isian diperiksa sebelum ditampilkan. */
export const toPost = (id: string, raw: unknown): Post | null => {
  const p = raw as Partial<Post> | null;
  if (!p || typeof p.uid !== 'string' || typeof p.at !== 'number') return null;
  const media = safeUrl(p.media) ? p.media : undefined;
  const kind = media && (p.kind === 'image' || p.kind === 'video' || p.kind === 'audio') ? p.kind : 'text';
  const caption = str(p.caption, 2000);
  const repost = typeof p.repost === 'string' && /^[\w-]{1,40}$/.test(p.repost) ? p.repost : undefined;
  if (!media && !caption.trim() && !repost) return null;
  return {
    id, repost, uid: p.uid, name: str(p.name, 30) || 'Tanpa nama', photo: safeUrl(p.photo) ? p.photo : undefined, caption,
    category: CATEGORIES.includes(p.category ?? '') ? p.category! : 'Lainnya', media, kind, music: safeUrl(p.music) ? p.music : undefined,
    series: str(p.series, 60) || undefined, episode: Number.isInteger(p.episode) ? p.episode : undefined, at: p.at,
    boostUntil: typeof p.boostUntil === 'number' ? Math.min(p.boostUntil, p.at + 30 * 86_400_000) : undefined,
  };
};

/** `extra`: unggahan dari tautan, yang mungkin sudah di luar 100 terbaru. */
export const loadFeed = async (extra?: string): Promise<Feed> => {
  const [posts, likes, comments, profiles, reports, members] = await Promise.all([
    get(query(ref(db, `${ROOT}/posts`), orderByKey(), limitToLast(100))),
    ...['likes', 'comments', 'profiles', 'reports', 'members'].map((p) => get(ref(db, `${ROOT}/${p}`))),
  ]).then((all) => all.map((s) => (s.val() ?? {}) as Record<string, any>));
  const missing = [extra, ...Object.values(posts).map((p) => p?.repost)].filter((id): id is string => typeof id === 'string' && /^[\w-]{1,40}$/.test(id) && !posts[id]);
  await Promise.all([...new Set(missing)].map(async (id) => {
    const raw = (await get(ref(db, `${ROOT}/posts/${id}`))).val();
    if (raw) posts[id] = raw;
  }));
  return {
    me: uidNow(),
    // Disembunyikan setelah tiga laporan.
    posts: Object.entries(posts).flatMap(([id, raw]) => {
      const p = toPost(id, raw);
      return p && Object.keys(reports[id] ?? {}).length < 3 ? [p] : [];
    }),
    likes,
    members,
    comments: Object.fromEntries(Object.entries(comments).map(([id, list]) => [id,
      Object.entries(list as Record<string, any>).map(([cid, c]) => ({ id: cid, uid: str(c?.uid, 128), name: str(c?.name, 30), text: str(c?.text, 500), at: Number(c?.at) || 0 }))])),
    profiles: Object.fromEntries(Object.entries(profiles).map(([uid, p]) => [uid, {
      name: str(p?.name, 30), bio: str(p?.bio, 200), photo: safeUrl(p?.photo) ? p.photo : '', cover: safeUrl(p?.cover) ? p.cover : '',
    }])),
  };
};

const me = () => {
  const uid = uidNow();
  if (!uid) throw new Error('Masuk dulu.');
  return uid;
};
// RTDB menolak nilai undefined.
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));

export const createPost = (post: Omit<Post, 'id' | 'uid' | 'at'>) => set(push(ref(db, `${ROOT}/posts`)), clean({ ...post, uid: me(), at: Date.now() }));
export const deletePost = async (id: string) => {
  await remove(ref(db, `${ROOT}/posts/${id}`));
  await Promise.all(['likes', 'comments', 'reports'].map((p) => remove(ref(db, `${ROOT}/${p}/${id}`))));
};
export const repostPost = (original: Post, name: string) =>
  set(push(ref(db, `${ROOT}/posts`)), clean({ uid: me(), name, repost: original.id, category: original.category, kind: 'text', caption: '', at: Date.now() }));
export const boostPost = (id: string, until: number) => update(ref(db, `${ROOT}/posts/${id}`), { boostUntil: until });
export const setLike = (id: string, on: boolean) => set(ref(db, `${ROOT}/likes/${id}/${me()}`), on || null);
export const joinCommunity = (category: string, on: boolean) => set(ref(db, `${ROOT}/members/${category}/${me()}`), on || null);
export const addComment = (id: string, name: string, text: string) => set(push(ref(db, `${ROOT}/comments/${id}`)), { uid: me(), name, text, at: Date.now() });
export const deleteComment = (post: string, id: string) => remove(ref(db, `${ROOT}/comments/${post}/${id}`));
export const report = (id: string) => set(ref(db, `${ROOT}/reports/${id}/${me()}`), true);
export const publishProfile = (profile: Profile) => set(ref(db, `${ROOT}/profiles/${me()}`), profile);
/** Dipakai saat akun dihapus. */
export const removeMine = async () => {
  const uid = me();
  const { posts } = await loadFeed();
  await Promise.all(posts.filter((p) => p.uid === uid).map((p) => deletePost(p.id)));
  await remove(ref(db, `${ROOT}/profiles/${uid}`));
  await Promise.all(CATEGORIES.map((c) => remove(ref(db, `${ROOT}/members/${c}/${uid}`))));
};
