import { useState, type FormEvent } from 'react';
import { BarChart3, Clapperboard, ImagePlus, Music, X } from 'lucide-react';
import { toKey } from '../lib/date';
import { kindOf, upload } from '../lib/media';
import { dayStreak } from '../lib/stats';
import { getData } from '../lib/store';
import { CATEGORIES } from '../lib/feed';
import { Avatar } from './PostCard';
import { toast } from './Toaster';

export function Composer({ category, onClose, onDone }: { category: string; onClose: () => void; onDone: () => void }) {
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState(category || 'Progres');
  const [file, setFile] = useState<File | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  const [drama, setDrama] = useState(false);
  const [series, setSeries] = useState('');
  const [episode, setEpisode] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const busy = progress !== null;
  const name = getData().name || 'Tanpa nama';
  const empty = !file && !music && !caption.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (empty) return;
    setProgress(0);
    try {
      const main = file ?? music;
      const media = main ? await upload(main, setProgress) : undefined;
      const extra = file && music ? await upload(music, setProgress) : undefined;
      await (await import('../lib/social')).createPost({
        name: name.slice(0, 30), photo: getData().profile?.photo || undefined, caption: caption.trim(), category: kind,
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
    <form className="composer" role="dialog" aria-modal="true" aria-label="Utas baru" onSubmit={submit}>
      <header><button type="button" onClick={onClose} disabled={busy} aria-label="Tutup"><X size={26} /></button><h2>Utas baru</h2></header>
      <div className="card write">
        <div className="me">
          <Avatar name={name} photo={getData().profile?.photo} />
          <div>
            <strong>{name}</strong>
            <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kategori">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        </div>
        <textarea rows={6} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Apa yang baru?" aria-label="Isi unggahan" autoFocus />
        {[file, music].map((f, i) => f && <p className="chosen" key={i}>{f.name}<button type="button" onClick={() => (i ? setMusic(null) : setFile(null))} aria-label={`Buang ${f.name}`}><X size={14} /></button></p>)}
        <div className="tools">
          <label><ImagePlus size={22} /><small>Foto/video</small><input type="file" accept="image/*,video/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <label><Music size={22} /><small>Musik</small><input type="file" accept="audio/*" hidden onChange={(e) => setMusic(e.target.files?.[0] ?? null)} /></label>
          <button type="button" onClick={() => setCaption(`Hari beruntunku sudah ${dayStreak(getData(), toKey(new Date()))} hari di DailyChapter. ${caption}`)}><BarChart3 size={22} /><small>Progresku</small></button>
          <button type="button" aria-pressed={drama} onClick={() => setDrama(!drama)}><Clapperboard size={22} /><small>Seri</small></button>
        </div>
        {drama && (
          <div className="times">
            <label>Judul seri<input value={series} maxLength={60} onChange={(e) => setSeries(e.target.value)} placeholder="Drama Rai dan Fafa" /></label>
            <label>Episode<input value={episode} inputMode="numeric" maxLength={4} onChange={(e) => setEpisode(e.target.value)} placeholder="1" /></label>
          </div>
        )}
      </div>
      {busy && <div className="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)}><i style={{ width: `${progress * 100}%` }} /></div>}
      <footer>
        <small>Bisa dilihat semua orang. Unggah hanya karya atau musik yang boleh kamu pakai.</small>
        <button className="posting" disabled={busy || empty}>{busy ? 'Mengunggah…' : 'Posting'}</button>
      </footer>
    </form>
  );
}
