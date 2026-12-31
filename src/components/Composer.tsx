import { useState, type FormEvent } from 'react';
import { ImagePlus, Music, X } from 'lucide-react';
import { toKey } from '../lib/date';
import { kindOf, upload } from '../lib/media';
import { dayStreak } from '../lib/stats';
import { getData } from '../lib/store';
import { CATEGORIES } from '../lib/feed';
import { toast } from './Toaster';

export function Composer({ category, onClose, onDone }: { category: string; onClose: () => void; onDone: () => void }) {
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState(category || 'Progres');
  const [file, setFile] = useState<File | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  const [series, setSeries] = useState('');
  const [episode, setEpisode] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const busy = progress !== null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file && !music && !caption.trim()) return toast('Tulis sesuatu atau pilih berkas.');
    setProgress(0);
    try {
      const main = file ?? music;
      const media = main ? await upload(main, setProgress) : undefined;
      const extra = file && music ? await upload(music, setProgress) : undefined;
      const data = getData();
      await (await import('../lib/social')).createPost({
        name: (data.name || 'Tanpa nama').slice(0, 30), photo: data.profile?.photo || undefined, caption: caption.trim(), category: kind,
        media, music: extra, kind: main ? kindOf(main.type)! : 'text',
        series: series.trim() || undefined, episode: series.trim() && Number(episode) > 0 ? Math.floor(Number(episode)) : undefined,
      });
      toast('Terunggah.');
      onDone();
    } catch (error) {
      toast(error instanceof Error && !('code' in error) ? error.message : 'Unggahan belum berhasil.');
      setProgress(null);
    }
  };

  return (
    <div className="composer" role="dialog" aria-modal="true" aria-label="Unggahan baru">
      <form className="card" onSubmit={submit}>
        <header><h2>Unggahan baru</h2><button type="button" className="icon-btn" onClick={onClose} disabled={busy} aria-label="Tutup"><X size={20} /></button></header>
        <textarea rows={4} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Apa progresmu hari ini?" aria-label="Caption" />
        <button type="button" className="link" onClick={() => setCaption(`Hari beruntunku sudah ${dayStreak(getData(), toKey(new Date()))} hari di DailyChapter. ${caption}`)}>Masukkan progresku</button>
        <label className="pick"><ImagePlus size={20} /> {file ? file.name : 'Foto atau video'}
          <input type="file" accept="image/*,video/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label className="pick"><Music size={20} /> {music ? music.name : 'Musik atau rekaman suara'}
          <input type="file" accept="audio/*" hidden onChange={(e) => setMusic(e.target.files?.[0] ?? null)} />
        </label>
        <label>Kategori
          <select value={kind} onChange={(e) => setKind(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <div className="times">
          <label>Judul seri (opsional)<input value={series} maxLength={60} onChange={(e) => setSeries(e.target.value)} placeholder="Drama Rai dan Fafa" /></label>
          <label>Episode<input value={episode} inputMode="numeric" maxLength={4} onChange={(e) => setEpisode(e.target.value)} placeholder="1" /></label>
        </div>
        <p className="muted">Unggahan bisa dilihat semua orang. Unggah hanya karya atau musik yang boleh kamu pakai.</p>
        {busy && <div className="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)}><i style={{ width: `${progress * 100}%` }} /></div>}
        <button className="primary" disabled={busy}>{busy ? 'Mengunggah…' : 'Unggah'}</button>
      </form>
    </div>
  );
}
