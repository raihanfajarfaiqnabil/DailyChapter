import { useState, type ChangeEvent } from 'react';
import { ImagePlus, ScanText, Sparkles } from 'lucide-react';
import { newHabit } from '../components/HabitForm';
import { iconFor } from '../components/icons';
import { toast } from '../components/Toaster';
import { parseText } from '../lib/parse';
import { askPermission } from '../lib/reminders';
import { readWithAi, useSession } from '../lib/session';
import { saveHabit } from '../lib/store';
import { timesOf } from '../lib/times';
import type { Habit } from '../lib/types';

export function Scan() {
  const { user, message } = useSession();
  const [text, setText] = useState('');
  const [found, setFound] = useState<Habit[]>([]);
  const [off, setOff] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const show = (list: Partial<Habit>[]) => {
    setFound(list.map((p) => newHabit(p)));
    setOff([]);
    setNote(list.length ? '' : 'Belum ada yang terdeteksi. Tulis satu kegiatan per baris, atau judul lalu daftar bernomor.');
  };

  const ai = async (image?: { data: string; mimeType: string }) => {
    setBusy(true);
    const list = await readWithAi(text, image);
    if (list) show(list);
    setBusy(false);
  };

  const photo = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 8_000_000) return setNote('Foto terlalu besar. Pakai yang di bawah 8 MB.');
    const reader = new FileReader();
    reader.onload = () => void ai({ data: String(reader.result).split(',')[1], mimeType: f.type });
    reader.readAsDataURL(f);
  };

  const chosen = found.filter((h) => !off.includes(h.id));
  const add = () => {
    if (chosen.some((h) => h.reminder)) void askPermission();
    chosen.forEach(saveHabit);
    toast(`${chosen.length} kebiasaan ditambahkan.`);
    location.hash = '#/beranda';
  };

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Scan teks</h1></header>
      <label>Tempel atau tulis rutinitas Anda
        <textarea rows={9} value={text} maxLength={8000} onChange={(e) => setText(e.target.value)}
          placeholder={'Pemakaian Pagi\n1. Cleanser – bilas bersih\n2. Sunscreen\n\nMinum 8 gelas air\nOlahraga 3x seminggu jam 17.00'} />
      </label>
      <div className="buttons">
        <button className="primary" disabled={!text.trim()} onClick={() => show(parseText(text))}><ScanText size={18} /> Deteksi otomatis</button>
        {user && (
          <>
            <button className="secondary" disabled={busy || !text.trim()} onClick={() => ai()}><Sparkles size={16} /> Baca dengan AI</button>
            <label className="secondary file"><ImagePlus size={16} /> Scan foto
              <input type="file" accept="image/*" hidden disabled={busy} onChange={photo} />
            </label>
          </>
        )}
      </div>
      <p className="muted">
        {user ? 'Deteksi otomatis berjalan di ponsel. Pilihan AI dan foto mengirim isi teks atau foto ke Google (Gemini).'
          : 'Deteksi otomatis berjalan di ponsel, tanpa internet. Masuk akun untuk pilihan AI dan scan foto.'}
      </p>
      {busy && <p role="status">AI sedang membaca…</p>}
      {(note || message) && <p className="error" role="alert">{note || message}</p>}

      {found.length > 0 && (
        <>
          <h2>Terdeteksi {found.length}</h2>
          <ul className="list">
            {found.map((h) => {
              const Icon = iconFor(h.icon);
              return (
                <li key={h.id} className={`habit found ${h.kind}`}>
                  <span className="habit-icon"><Icon size={20} /></span>
                  <span className="habit-text">
                    <strong>{h.name}</strong>
                    {h.reminder && <small>Jam {timesOf(h).join(', ')}</small>}
                    {h.target > 1 && <small>{h.target} {h.unit} per hari</small>}
                    {h.schedule.type === 'weekly' && <small>{h.schedule.times} kali seminggu</small>}
                    {h.steps && <small>{h.steps.map((s, i) => `${i + 1}. ${s.title}`).join('  ')}</small>}
                  </span>
                  <input type="checkbox" checked={!off.includes(h.id)} aria-label={`Pilih ${h.name}`}
                    onChange={() => setOff(off.includes(h.id) ? off.filter((x) => x !== h.id) : [...off, h.id])} />
                </li>
              );
            })}
          </ul>
          <div className="buttons"><button className="primary" disabled={!chosen.length} onClick={add}>Tambahkan {chosen.length}</button></div>
          <p className="muted">Jam dan rinciannya bisa diubah setelah ditambahkan.</p>
        </>
      )}
    </div>
  );
}
