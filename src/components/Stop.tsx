import { Share } from '@capacitor/share';
import { useState } from 'react';
import { Share2 } from 'lucide-react';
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

export function StopTools({ start, today, days, text, onStart }: { start: string; today: string; days: number; text: string; onStart: (v: string) => void }) {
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
      {edit ? <StartDate value={start} today={today} onChange={onStart} />
        : <button className="link" onClick={() => setEdit(true)}>Mulai {format(start, { day: 'numeric', month: 'long', year: 'numeric' })}. Ubah tanggal</button>}
    </section>
  );
}
