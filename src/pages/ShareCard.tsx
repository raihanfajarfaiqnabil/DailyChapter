import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useEffect, useRef, useState } from 'react';
import { Film, Share2 } from 'lucide-react';
import { drawCard, SHARE_URL, type CardInfo } from '../lib/card';
import { isNative } from '../lib/native';
import { activeTitle, earnedPoints, FRAMES, owns } from '../lib/rewards';
import { dayStreak } from '../lib/stats';
import type { Data } from '../lib/types';

const VIDEO = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/mp4');
const TEXT = `Aku lagi membangun kebiasaan baik di DailyChapter. Unduh: https://${SHARE_URL}`;

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

const send = async (blob: Blob, name: string) => {
  if (isNative) {
    const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
    await Share.share({ text: TEXT, files: [uri] });
    return 'dibagikan';
  }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text: TEXT });
    return 'dibagikan';
  }
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'diunduh';
};

export function ShareCard({ data, today }: { data: Data; today: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [frame, setFrame] = useState('biru');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const recording = useRef(false);
  const colors = FRAMES.find((f) => f.id === frame)!;
  const info: CardInfo = {
    name: data.name, title: activeTitle(data, today), streak: dayStreak(data, today), points: earnedPoints(data),
    done: Object.values(data.logs).filter((l) => l.done).length, from: colors.from, to: colors.to, accent: colors.accent,
  };
  const latest = useRef(info);
  latest.current = info;

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = './logo.png';
  }, []);

  const animate = (seconds: number) =>
    new Promise<void>((resolve) => {
      const start = performance.now();
      const still = !recording.current && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const step = (now: number) => {
        const ctx = canvas.current?.getContext('2d');
        if (!ctx) return resolve();
        const t = still ? 1 : Math.min(1, (now - start) / (seconds * 1000));
        drawCard(ctx, latest.current, logo, t);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

  useEffect(() => void animate(1.6), [frame, logo]);

  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try {
      setMessage(`Kartu ${await job()}.`);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMessage('Belum berhasil dibagikan. Coba lagi.');
    }
    setBusy(false);
  };

  const image = () =>
    run(async () => {
      drawCard(canvas.current!.getContext('2d')!, latest.current, logo, 1);
      const blob = await new Promise<Blob>((ok, no) => canvas.current!.toBlob((b) => (b ? ok(b) : no(new Error('kanvas'))), 'image/png'));
      return send(blob, 'dailychapter.png');
    });

  const video = () =>
    run(async () => {
      recording.current = true;
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(canvas.current!.captureStream(30), { mimeType: 'video/mp4' });
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const stopped = new Promise((r) => (recorder.onstop = r));
      recorder.start();
      await animate(3);
      recorder.stop();
      await stopped;
      recording.current = false;
      return send(new Blob(chunks, { type: 'video/mp4' }), 'dailychapter.mp4');
    });

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Bagikan</h1></header>
      <canvas ref={canvas} className="share-canvas" width={1080} height={1350} role="img"
        aria-label={`Kartu pencapaian: ${info.streak} hari beruntun, ${info.points} poin`} />
      <div className="segmented wrap" role="group" aria-label="Bingkai">
        {FRAMES.filter((f) => owns(data, f.id)).map((f) => <button key={f.id} aria-pressed={frame === f.id} onClick={() => setFrame(f.id)}>{f.name.replace('Kartu ', '')}</button>)}
      </div>
      <div className="buttons">
        <button className="primary" disabled={busy} onClick={image}><Share2 size={18} /> Bagikan gambar</button>
        {VIDEO && <button className="secondary" disabled={busy} onClick={video}><Film size={18} /> Bagikan video</button>}
      </div>
      <p className="muted">Kartu memuat nama panggilan, gelar, dan angkamu, tanpa daftar kebiasaan. Bingkai lain bisa ditukar di halaman Reward.</p>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
