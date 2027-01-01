import '@fontsource/scheherazade-new/arabic-400.css';
import { useEffect, useState } from 'react';
import { Bookmark, Check, Minus, Plus } from 'lucide-react';
import yasin from '../data/yasin.json';
import { toast } from '../components/Toaster';
import { setIbadah } from '../lib/store';
import type { Data } from '../lib/types';

const VIEW = 'dailychapter:yasin-tampilan';
const MARK = 'dailychapter:yasin-ayat';
const load = () => {
  try {
    return { size: 30, latin: true, arti: true, ...JSON.parse(localStorage.getItem(VIEW) ?? '{}') } as { size: number; latin: boolean; arti: boolean };
  } catch {
    return { size: 30, latin: true, arti: true };
  }
};
const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const go = (n: number) => document.getElementById(`ayat-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function Yasin({ data, today }: { data: Data; today: string }) {
  const [view, setView] = useState(load);
  const [mark, setMark] = useState(() => Number(localStorage.getItem(MARK)) || 0);
  const done = !!data.ibadah?.[`${today}|tilawah`]?.n;
  const total = yasin.ayat.length;
  const change = (next: Partial<typeof view>) => setView((v) => {
    const value = { ...v, ...next };
    localStorage.setItem(VIEW, JSON.stringify(value));
    return value;
  });
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const keep = (n: number) => {
    const next = mark === n ? 0 : n;
    localStorage.setItem(MARK, String(next));
    setMark(next);
    toast(next ? `Ditandai: terakhir dibaca ayat ${next}.` : 'Tanda dihapus.');
  };

  return (
    <div className="page narrow yasin">
      <header className="yasin-cover">
        <p className="arab" lang="ar" dir="rtl">يس</p>
        <h1>Surat Yasin</h1>
        <p>Surat ke-36, {total} ayat, Makkiyah</p>
        {mark > 0 && <button onClick={() => go(mark)}><Bookmark size={16} /> Lanjut dari ayat {mark}</button>}
      </header>

      <div className="yasin-bar" role="group" aria-label="Tampilan bacaan">
        <button aria-label="Kecilkan huruf Arab" disabled={view.size <= 22} onClick={() => change({ size: view.size - 3 })}><Minus size={16} /></button>
        <button aria-label="Besarkan huruf Arab" disabled={view.size >= 48} onClick={() => change({ size: view.size + 3 })}><Plus size={16} /></button>
        <button aria-pressed={view.latin} onClick={() => change({ latin: !view.latin })}>Latin</button>
        <button aria-pressed={view.arti} onClick={() => change({ arti: !view.arti })}>Arti</button>
        <select aria-label="Lompat ke ayat" value="" onChange={(e) => go(Number(e.target.value))}>
          <option value="" disabled>Ayat</option>
          {yasin.ayat.map((_, i) => <option key={i} value={i + 1}>Ayat {i + 1}</option>)}
        </select>
      </div>

      <p className="arab bismillah" lang="ar" dir="rtl" style={{ fontSize: view.size }}>{yasin.bismillah[0]}</p>

      <ol>
        {yasin.ayat.map(([arab, latin, arti], i) => (
          <li key={i} id={`ayat-${i + 1}`} className={mark === i + 1 ? 'marked' : ''}>
            <button className="num" onClick={() => keep(i + 1)} aria-pressed={mark === i + 1} aria-label={`Tandai ayat ${i + 1}`}>{i + 1}</button>
            <p className="arab" lang="ar" dir="rtl" style={{ fontSize: view.size }}>{arab} <span>﴿{digits(i + 1)}﴾</span></p>
            {view.latin && <p className="latin">{latin}</p>}
            {view.arti && <p>{arti}</p>}
          </li>
        ))}
      </ol>

      <button className="primary wide" disabled={done} onClick={() => { setIbadah(today, 'tilawah', 1); toast('Masya Allah. Tilawah hari ini tercatat.'); }}>
        <Check size={18} /> {done ? 'Tilawah hari ini sudah tercatat' : 'Selesai dibaca'}
      </button>
      <p className="muted">Nomor ayat bisa diketuk untuk menandai. Teks dan terjemahan dari Kementerian Agama RI (quran.kemenag.go.id).</p>
    </div>
  );
}
