import type { Worker } from 'tesseract.js';

let worker: Promise<Worker> | null = null;

const getWorker = () =>
  (worker ??= import('tesseract.js').then(({ createWorker }) => {
    const base = new URL('ocr/', document.baseURI).href;
    return createWorker('eng', 1, { workerPath: `${base}worker.min.js`, corePath: base, langPath: base, workerBlobURL: false });
  }).catch((e) => {
    worker = null;
    throw e;
  }));

/** Perkecil foto besar dan jadikan abu-abu agar lebih cepat dan jelas dibaca. */
const prepare = async (file: Blob) => {
  const img = await createImageBitmap(file);
  const scale = Math.min(2, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'grayscale(1) contrast(1.2)';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas;
};

/** Teks pada foto kemasan. Foto tidak keluar dari perangkat. */
export const readText = async (file: Blob) => (await (await getWorker()).recognize(await prepare(file))).data.text;
