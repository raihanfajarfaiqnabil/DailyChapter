import type { Habit, Step } from './types';

export interface ProductType {
  id: string;
  label: string;
  /** Urutan pemakaian; angka kecil dipakai lebih dulu. */
  order: number;
  am: boolean;
  pm: boolean;
  note: string;
  words: RegExp;
}

// Urutan daftar = prioritas pengenalan: jenis yang lebih spesifik lebih dulu.
export const TYPES: ProductType[] = [
  { id: 'sunscreen', label: 'Sunscreen', order: 90, am: true, pm: false, note: 'Pakai paling akhir di pagi hari, ulangi tiap 2–3 jam di luar ruangan.', words: /sun\s*screen|sun\s*block|\bspf\s*\d|uv\s*(shield|protect|defen)|tabir surya/g },
  { id: 'remover', label: 'Pembersih makeup', order: 5, am: false, pm: true, note: 'Angkat makeup dan sunscreen sebelum cuci muka.', words: /micellar|make\s*-?up\s*remover|cleansing\s*(oil|balm|water)/g },
  { id: 'cleanser', label: 'Pembersih wajah', order: 10, am: true, pm: true, note: 'Pijat lembut lalu bilas hingga bersih.', words: /cleanser|cleansing|face\s*wash|facial\s*(wash|foam)|sabun (muka|wajah)/g },
  { id: 'exfoliant', label: 'Eksfoliasi', order: 25, am: false, pm: true, note: 'Cukup 1–3 kali seminggu, malam hari.', words: /exfoli|peeling|\bscrub\b|\baha\b|\bbha\b|glycolic|lactic acid/g },
  { id: 'spot', label: 'Obat totol jerawat', order: 55, am: false, pm: true, note: 'Oleskan tipis pada jerawat saja.', words: /spot\s*(gel|treatment|care|cream)|acne\s*patch/g },
  { id: 'eye', label: 'Krim mata', order: 50, am: true, pm: true, note: 'Tepuk lembut di sekitar mata.', words: /\beye\s*(cream|gel|serum)/g },
  { id: 'toner', label: 'Toner', order: 20, am: true, pm: true, note: 'Ratakan dengan telapak tangan atau kapas.', words: /\btoner\b|toning|tonic|penyegar/g },
  { id: 'essence', label: 'Essence', order: 30, am: true, pm: true, note: 'Tepuk-tepuk hingga meresap.', words: /essence/g },
  { id: 'serum', label: 'Serum', order: 40, am: true, pm: true, note: 'Teteskan secukupnya lalu ratakan.', words: /serum|ampoule|ampul/g },
  { id: 'mask', label: 'Masker', order: 45, am: false, pm: true, note: 'Cukup 1–2 kali seminggu.', words: /\b(sheet|clay|wash[\s-]*off)?\s*mask\b|masker/g },
  { id: 'moisturizer', label: 'Pelembap', order: 60, am: true, pm: true, note: 'Oleskan merata untuk mengunci kelembapan.', words: /moisturi[sz]|pelembab|pelembap|gel\s*cream|day\s*cream|night\s*cream|lotion|emulsion/g },
];

export const typeById = (id: string) => TYPES.find((t) => t.id === id);

/** Jenis produk dari tulisan di kemasan. null bila tidak dikenali. */
export const classify = (text: string): ProductType | null => {
  const t = text.toLowerCase().replace(/\s+/g, ' ');
  return TYPES.find((type) => t.match(type.words)) ?? null;
};

/** Malam/pagi saja bila kemasannya menyebutkan demikian. */
export const whenFor = (text: string, type: ProductType | null) => {
  const t = text.toLowerCase();
  if (/\bnight\b|\bovernight\b|malam|retinol/.test(t)) return { am: false, pm: true };
  if (/\bday\s*(cream|serum|gel)|morning|vitamin\s*c\b/.test(t)) return { am: true, pm: false };
  return { am: type?.am ?? true, pm: type?.pm ?? true };
};

/** Tebakan nama: baris yang paling banyak berisi kata sungguhan. */
export const guessName = (text: string) => {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/[^A-Za-z0-9&%+\- ]/g, ' ').replace(/\s+/g, ' ').trim())
    .map((l) => ({ l, words: l.split(' ').filter((w) => /^[A-Za-z]{3,}$/.test(w)) }))
    .filter((x) => x.words.join('').length >= 5 && x.words.join('').length >= x.l.replace(/ /g, '').length * 0.6);
  return lines.slice(0, 3).map((x) => x.l).join(' ').slice(0, 60);
};

export interface Product {
  name: string;
  type: string;
  am: boolean;
  pm: boolean;
}

/**
 * Langkah rutinitas dalam urutan pemakaian. Langkah lama dipertahankan,
 * produk baru diselipkan sesuai jenisnya; judul yang sama tidak digandakan.
 */
export const mergeSteps = (old: Step[], products: Product[]): Step[] => {
  const seen = new Set(old.map((s) => s.title.toLowerCase()));
  const items = old.map((s) => ({ step: s, order: classify(s.title)?.order ?? 70 }));
  products.forEach((p, i) => {
    const type = typeById(p.type);
    const title = p.name.trim() || type?.label || 'Produk';
    if (seen.has(title.toLowerCase())) return;
    seen.add(title.toLowerCase());
    items.push({ step: { id: `p${Date.now()}-${i}`, title, note: type?.note ?? '' }, order: type?.order ?? 70 });
  });
  return items.sort((a, b) => a.order - b.order).map((x) => x.step);
};

export const ROUTINES = [
  { key: 'am', name: 'Skincare pagi', icon: 'sun', reminder: '06:30' },
  { key: 'pm', name: 'Skincare malam', icon: 'moon', reminder: '21:00' },
] as const;

/** Rutinitas skincare aktif dengan nama yang sama, bila sudah ada. */
export const findRoutine = (habits: Habit[], name: string) =>
  habits.find((h) => h.status === 'active' && h.name.toLowerCase() === name.toLowerCase() && h.steps?.length);
