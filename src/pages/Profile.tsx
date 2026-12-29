import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useRef, useState, type ChangeEvent } from 'react';
import { toKey } from '../lib/date';
import { Account } from '../components/Account';
import { ACCENTS, setAccent, useAccent } from '../lib/accent';
import { isNative } from '../lib/native';
import { parseData, resetAll, restore, setName, update } from '../lib/store';
import type { Data } from '../lib/types';

const THEMES: [Data['theme'], string][] = [['system', 'Ikuti perangkat'], ['light', 'Terang'], ['dark', 'Gelap']];

export function Profile({ data }: { data: Data }) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const accent = useAccent();

  const exportData = async () => {
    const name = `dailychapter-${toKey(new Date())}.json`;
    if (isNative) {
      // WebView tidak bisa mengunduh: tulis berkas lalu buka menu Bagikan.
      try {
        const { uri } = await Filesystem.writeFile({ path: name, data: JSON.stringify(data), directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ title: name, files: [uri] });
      } catch {
        setMessage('Cadangan belum dibagikan.');
      }
      return;
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const next = parseData(await f.text());
      if (!confirm('Ganti semua data dengan isi cadangan? Jika sudah masuk, data di cloud ikut diganti.')) return;
      restore(next);
      setMessage('Data dipulihkan.');
    } catch {
      setMessage('Berkas ini bukan cadangan DailyChapter. Pilih berkas .json hasil ekspor.');
    }
  };

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Profil</h1></header>
      <label>Nama panggilan
        <input value={data.name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      </label>

      <h2>Tema</h2>
      <div className="segmented" role="group" aria-label="Tema">
        {THEMES.map(([key, label]) => <button key={key} aria-pressed={data.theme === key} onClick={() => update((d) => ({ ...d, theme: key }))}>{label}</button>)}
      </div>

      <h2>Warna sampul</h2>
      <div className="swatches" role="group" aria-label="Warna sampul">
        {ACCENTS.map(([key, label, color]) => (
          <button key={key} aria-pressed={accent === key} onClick={() => setAccent(key)}><i style={{ background: color }} />{label}</button>
        ))}
      </div>

      <Account />

      <h2>Lainnya</h2>
      <div className="buttons">
        <a className="secondary" href="#/scan">Scan teks</a>
        <a className="secondary" href="#/produk">Scan produk</a>
        <a className="secondary" href="#/fokus">Timer fokus</a>
        <a className="secondary" href="#/bantuan">Bantuan dan uji pengingat</a>
      </div>

      <h2>Data Anda</h2>
      <p className="muted">Catatan tersimpan di perangkat ini, dan juga di cloud bila Anda masuk. Ekspor cadangan sesekali.</p>
      <div className="buttons">
        <button className="secondary" onClick={exportData}>Ekspor cadangan</button>
        <button className="secondary" onClick={() => file.current?.click()}>Pulihkan dari cadangan</button>
        <button className="secondary danger" onClick={() => confirm('Hapus semua kebiasaan dan riwayat? Jika sudah masuk, data di cloud dan perangkat lain ikut terhapus. Ini tidak bisa dibatalkan.') && resetAll()}>Hapus semua data</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
