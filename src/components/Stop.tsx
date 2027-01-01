import { ask } from './Dialog';
import { Share } from '@capacitor/share';
import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { format } from '../lib/date';
import { isNative } from '../lib/native';
import { toast } from './Toaster';

/** Tanggal mulai boleh dimundurkan: banyak yang sudah berhenti sebelum memasang aplikasi. */
export function StartDate({ value, today, onChange }: { value: string; today: string; onChange: (v: string) => void }) {
  return (
    <label>Sudah berhenti sejak
      <input type="date" value={value} max={today} onChange={(e) => e.target.value && e.target.value <= today && onChange(e.target.value)} />
    </label>
  );
}

export type Mode = 'sudah' | 'belum' | 'tidak';

export function ModePick({ verb, value, onChange }: { verb: string; value: Mode; onChange: (m: Mode) => void }) {
  const options: [Mode, string, string][] = [
    ['sudah', 'Aku sudah berhenti', 'Hitung sejak tanggal berhenti'],
    ['belum', 'Aku belum berhenti', `Catat tiap hari kalau berhasil tidak ${verb}`],
    ['tidak', `Aku memang tidak ${verb}`, 'Catat dan pertahankan'],
  ];
  return (
    <fieldset className="modes">
      <legend>Posisimu sekarang</legend>
      {options.map(([id, title, sub]) => (
        <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(id)}><b>{title}</b><small>{sub}</small></button>
      ))}
    </fieldset>
  );
}

/** Tombol harian: tidak melakukan / melakukan. */
export function DailyCheck({ verb, answer, onAnswer, mode, onMode }: { verb: string; answer?: 0 | 1; onAnswer: (clean: boolean) => void; mode?: 'belum' | 'tidak'; onMode: (m?: 'belum') => void }) {
  return (
    <section className="card daily-check">
      <h2>Hari ini bagaimana?</h2>
      <div>
        <button className="yes" aria-pressed={answer === 1} onClick={() => onAnswer(true)}><Check size={18} /> Tidak {verb}</button>
        <button className="no" aria-pressed={answer === 0} onClick={() => answer !== 0 && void ask(`Catat hari ini ${verb}? Hitungan mulai lagi dari nol.`, { ok: 'Ya, catat' }).then((ok) => ok && onAnswer(false))}>Hari ini {verb}</button>
      </div>
      <p className="muted" role="status">{answer === 1 ? 'Tercatat. Alhamdulillah, pertahankan.' : answer === 0 ? 'Tercatat jujur. Besok coba lagi, rekormu tetap tersimpan.' : 'Belum dijawab.'}</p>
      <button className="link" onClick={() => onMode(mode === 'belum' ? undefined : 'belum')}>{mode === 'belum' ? 'Aku sekarang sudah berhenti' : 'Aku sebenarnya belum berhenti'}</button>
    </section>
  );
}

export function StopTools({ start, today, days, text, onStart }: { start: string; today: string; days: number; text: string; onStart?: (v: string) => void }) {
  const [edit, setEdit] = useState(false);
  const share = async () => {
    const message = `Sudah ${days} hari ${text}. Dicatat di DailyChapter.`;
    try {
      if (isNative) await Share.share({ text: message });
      else if (navigator.share) await navigator.share({ text: message });
      else {
        await navigator.clipboard.writeText(message);
        toast('Teks disalin.');
      }
    } catch { /* dibatalkan */ }
  };
  return (
    <section className="card stop-tools">
      <button className="primary" onClick={share}><Share2 size={18} /> Banggakan pencapaianku</button>
      {!onStart ? null : edit ? <StartDate value={start} today={today} onChange={onStart} />
        : <button className="link" onClick={() => setEdit(true)}>Mulai {format(start, { day: 'numeric', month: 'long', year: 'numeric' })}. Ubah tanggal</button>}
    </section>
  );
}
