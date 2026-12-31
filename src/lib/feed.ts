import type { Post } from './social';

export const CATEGORIES = ['Progres', 'English', 'Belajar', 'Edukasi', 'Motivasi', 'Ibadah', 'Drama', 'Lainnya'];

/** Urutan beranda Sosmed: yang dipromosikan dulu, lalu terbaru. */
export const arrange = (posts: Post[], category: string, hidden: string[], now: number) =>
  posts
    .filter((p) => (!category || p.category === category) && !hidden.includes(p.uid))
    .sort((a, b) => Number((b.boostUntil ?? 0) > now) - Number((a.boostUntil ?? 0) > now) || b.at - a.at);

/** Semua episode satu seri milik satu pembuat, berurutan. */
export const episodes = (posts: Post[], uid: string, series: string) =>
  posts.filter((p) => p.uid === uid && p.series?.toLowerCase() === series.toLowerCase()).sort((a, b) => (a.episode ?? 0) - (b.episode ?? 0) || a.at - b.at);
