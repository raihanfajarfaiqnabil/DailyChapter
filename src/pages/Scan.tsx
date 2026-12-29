import { useState } from 'react';
import { Camera, ScanText } from 'lucide-react';
import { newHabit } from '../components/HabitForm';
import { iconFor } from '../components/icons';
import { toast } from '../components/Toaster';
import { parseText } from '../lib/parse';
import { askPermission } from '../lib/reminders';
import { saveHabit } from '../lib/store';
import { timesOf } from '../lib/times';
import type { Habit } from '../lib/types';

export function Scan() {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Habit[]>([]);
  const [off, setOff] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const show = (list: Partial<Habit>[]) => {
    setFound(list.map((p) => newHabit(p)));
    setOff([]);
    setNote(list.length ? '' : 'Belum ada yang terdeteksi. Tulis satu kegiatan per baris, atau judul lalu daftar bernomor.');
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
      <a className="scan-link" href="#/produk"><Camera size={20} /><span><strong>Scan foto produk</strong><small>Kenali cleanser, toner, serum, dan lainnya</small></span></a>
      <label>Tempel atau tulis rutinitas Anda
        <textarea rows={9} value={text} maxLength={8000} onChange={(e) => setText(e.target.value)}
          placeholder={'bangun jam 5 lalu olahraga dan baca buku\n\nPemakaian Pagi\n1. Cleanser – bilas bersih\n2. Sunscreen\n\nMinum 8 gelas air\nOlahraga 3x seminggu jam 17.00'} />
      </label>
      <div className="buttons">
        <button className="primary" disabled={!text.trim()} onClick={() => show(parseText(text))}><ScanText size={18} /> Deteksi otomatis</button>
      </div>
      <p className="muted">Berjalan di perangkat, tanpa internet. Teks tidak dikirim ke mana pun. Periksa hasilnya sebelum menambahkan.</p>
      {note && <p className="error" role="alert">{note}</p>}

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
