import { Apple, Bed, Book, Brain, Droplet, Dumbbell, Footprints, Languages, Leaf, Moon, PenLine, Smartphone, Sparkles, Sun, Wallet, Ban } from 'lucide-react';

export const ICONS = {
  book: Book, dumbbell: Dumbbell, droplet: Droplet, languages: Languages, sparkles: Sparkles, moon: Moon,
  bed: Bed, sun: Sun, walk: Footprints, brain: Brain, pen: PenLine, leaf: Leaf, apple: Apple,
  wallet: Wallet, phone: Smartphone, ban: Ban,
} as const;
export const ICON_LABELS: Record<keyof typeof ICONS, string> = {
  book: 'Buku', dumbbell: 'Olahraga', droplet: 'Air', languages: 'Bahasa', sparkles: 'Perawatan', moon: 'Malam',
  bed: 'Tidur', sun: 'Pagi', walk: 'Jalan', brain: 'Belajar', pen: 'Menulis', leaf: 'Tenang', apple: 'Makanan',
  wallet: 'Keuangan', phone: 'Ponsel', ban: 'Berhenti',
};
export const iconFor = (key: string) => ICONS[key as keyof typeof ICONS] ?? Book;

const KEYS = Object.keys(ICONS);
/** Warna ubin yang tetap untuk tiap ikon. */
export const toneFor = (key: string) => `t${Math.max(0, KEYS.indexOf(key)) % 5}`;
