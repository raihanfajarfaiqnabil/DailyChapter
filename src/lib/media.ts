/** Unggah media ke Cloudinary, bergantian antar akun agar tidak cepat penuh. */
export const CLOUDS = ['tx9jp9b3', 'weazytmk', 'nej09dmq', 'eorpvnlm', 'nbhedwd5', 'vmdy0q78', 'zbsaepuh', 'iqs1orid', 'wzjtxaqd', 'wngp8ewv', 'b2gzhhzm'];
const PRESET = 'dailychapter_upload';
const NEXT = 'dailychapter:cloud-next';
const BAD = 'dailychapter:cloud-bad';
const MB = 1024 * 1024;
export const LIMITS = { image: 10 * MB, video: 100 * MB, audio: 20 * MB };

export type MediaKind = keyof typeof LIMITS;
export const kindOf = (type: string): MediaKind | null =>
  type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : type.startsWith('audio/') ? 'audio' : null;

/** Hanya alamat Cloudinary yang ditampilkan: isi database bisa ditulis siapa saja. */
export const safeUrl = (url: unknown): url is string => typeof url === 'string' && url.startsWith('https://res.cloudinary.com/');

/** Urutan percobaan: mulai dari giliran berikutnya; akun yang baru gagal ditaruh terakhir. */
export const order = (start: number, bad: Record<string, number>, now: number) => {
  const list = CLOUDS.map((_, i) => CLOUDS[(start + i) % CLOUDS.length]);
  const failed = (c: string) => !!bad[c] && now - bad[c] < 3_600_000;
  return [...list.filter((c) => !failed(c)), ...list.filter(failed)];
};

const send = (cloud: string, file: Blob, progress: (p: number) => void) =>
  new Promise<string>((resolve, reject) => {
    const form = new FormData();
    form.append('upload_preset', PRESET);
    form.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && progress(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const url = JSON.parse(xhr.responseText).secure_url;
        if (xhr.status === 200 && safeUrl(url)) return resolve(url);
      } catch { /* jawaban bukan JSON */ }
      reject(new Error('ditolak'));
    };
    xhr.onerror = xhr.ontimeout = () => reject(new Error('jaringan'));
    xhr.send(form);
  });

/** Foto diperkecil dulu agar hemat kuota dan ruang. */
export const shrink = async (file: File, max = 1600): Promise<Blob> => {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
};

export const upload = async (file: File, progress: (p: number) => void = () => {}, sender = send): Promise<string> => {
  const kind = kindOf(file.type);
  if (!kind) throw new Error('Pilih berkas foto, video, atau musik.');
  const blob = await shrink(file);
  if (blob.size > LIMITS[kind]) throw new Error(`Berkas terlalu besar. Batas ${kind === 'image' ? 'foto' : kind === 'video' ? 'video' : 'musik'} ${LIMITS[kind] / MB} MB.`);
  const start = Number(localStorage.getItem(NEXT) ?? Math.floor(Math.random() * CLOUDS.length)) || 0;
  const bad: Record<string, number> = JSON.parse(localStorage.getItem(BAD) ?? '{}');
  for (const cloud of order(start, bad, Date.now()).slice(0, 5)) {
    try {
      const url = await sender(cloud, blob, progress);
      localStorage.setItem(NEXT, String((CLOUDS.indexOf(cloud) + 1) % CLOUDS.length));
      delete bad[cloud];
      localStorage.setItem(BAD, JSON.stringify(bad));
      return url;
    } catch {
      bad[cloud] = Date.now();
      localStorage.setItem(BAD, JSON.stringify(bad));
    }
  }
  throw new Error('Unggahan gagal di beberapa server. Periksa koneksi lalu coba lagi.');
};
