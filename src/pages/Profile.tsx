import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { BellRing, ChevronRight, CircleHelp, Download, ShieldCheck, Lock, RefreshCw, ScanText, Send, Trash2, Trophy, Upload } from 'lucide-react';
import { Account } from '../components/Account';
import { AlarmSettings } from '../components/AlarmSettings';
import { CloudSettings } from '../components/CloudSettings';
import { toast } from '../components/Toaster';
import { ACCENTS, setAccent, useAccent } from '../lib/accent';
import { toKey } from '../lib/date';
import { fullDays } from '../lib/ibadah';
import { isNative } from '../lib/native';
import { activeTitle, balance, titles } from '../lib/rewards';
import { dayStreak, levelInfo, totalXp } from '../lib/stats';
import { parseData, resetAll, restore, setName, update } from '../lib/store';
import type { Data } from '../lib/types';
import { checkNow, DOWNLOAD_PAGE } from '../lib/update';

const THEMES: [Data['theme'], string][] = [['system', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']];
const TABS = ['Ringkasan', 'Tampilan', 'Akun & data'] as const;

const Row = ({ icon, label, hint, href, onClick, danger }: { icon: ReactNode; label: string; hint?: string; href?: string; onClick?: () => void; danger?: boolean }) => {
  const body = (
    <>
      <span className="row-icon">{icon}</span>
      <span className="row-text"><strong>{label}</strong>{hint && <small>{hint}</small>}</span>
      <ChevronRight size={18} />
    </>
  );
  const cls = `row ${danger ? 'danger' : ''}`;
  return <li>{href ? <a className={cls} href={href}>{body}</a> : <button className={cls} onClick={onClick}>{body}</button>}</li>;
};

const shareApp = async () => {
  const text = 'Coba DailyChapter, aplikasi kebiasaan harian. Make Every Day Count.';
  try {
    if (isNative) await Share.share({ text, url: DOWNLOAD_PAGE });
    else if (navigator.share) await navigator.share({ text, url: DOWNLOAD_PAGE });
    else {
      await navigator.clipboard.writeText(DOWNLOAD_PAGE);
      toast('Tautan unduh disalin.');
    }
  } catch { /* pengguna membatalkan */ }
};

export function Profile({ data }: { data: Data }) {
  const file = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Ringkasan');
  const accent = useAccent();
  const today = toKey(new Date());
  const all = titles(data, today);
  const open = all.filter((t) => t.value >= t.goal).length;
  const stats: [string, number][] = [
    ['Poin', balance(data)], ['Hari beruntun', dayStreak(data, today)],
    ['Tugas selesai', Object.values(data.logs).filter((l) => l.done).length], ['Hari salat lengkap', fullDays(data).length],
  ];

  const exportData = async () => {
    const name = `dailychapter-${today}.json`;
    if (isNative) {
      // WebView tidak bisa mengunduh: tulis berkas lalu buka menu Bagikan.
      try {
        const { uri } = await Filesystem.writeFile({ path: name, data: JSON.stringify(data), directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ title: name, files: [uri] });
      } catch {
        toast('Cadangan belum dibagikan.');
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
      toast('Data dipulihkan.');
    } catch {
      toast('Berkas ini bukan cadangan DailyChapter. Pilih berkas .json hasil ekspor.');
    }
  };

  return (
    <div className="page narrow profile">
      <header className="page-head"><h1>Profil</h1></header>

      <section className="me-card">
        <span className="avatar" aria-hidden="true">{(data.name.trim()[0] ?? '?').toUpperCase()}</span>
        <div>
          <input value={data.name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Tulis namamu" aria-label="Nama panggilan" />
          <small>{activeTitle(data, today)}, level {levelInfo(totalXp(data)).level}</small>
        </div>
      </section>

      <div className="segmented" role="group" aria-label="Bagian profil">
        {TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === 'Ringkasan' && (
        <>
          <ul className="stat-grid">
            {stats.map(([label, value]) => <li key={label}><strong>{value.toLocaleString('id-ID')}</strong><small>{label}</small></li>)}
          </ul>
          <a className="card seals" href="#/reward" aria-label={`Gelar: ${open} dari ${all.length} terbuka. Buka Reward`}>
            <h2>Gelar <small>{open} dari {all.length}</small></h2>
            <div>{all.map((t) => <span key={t.id} className={t.value >= t.goal ? 'on' : ''}>{t.value >= t.goal ? <Trophy size={18} /> : <Lock size={16} />}</span>)}</div>
          </a>
          <ul className="rows">
            <Row icon={<BellRing size={20} />} label="Pengingat layar penuh" hint="Atur dan coba" onClick={() => setTab('Tampilan')} />
            <Row icon={<Send size={20} />} label="Ajak teman" hint="Bagikan tautan unduh" onClick={shareApp} />
            <Row icon={<ScanText size={20} />} label="Scan teks" hint="Daftar jadi kebiasaan" href="#/scan" />
            <Row icon={<CircleHelp size={20} />} label="Bantuan dan uji pengingat" href="#/bantuan" />
            <Row icon={<ShieldCheck size={20} />} label="Syarat & privasi" href="#/privasi" />
            <Row icon={<RefreshCw size={20} />} label="Cek pembaruan" onClick={async () => toast(await checkNow())} />
          </ul>
        </>
      )}

      {tab === 'Tampilan' && (
        <>
        <AlarmSettings />
        <section className="card">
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
        </section>
        </>
      )}

      {tab === 'Akun & data' && (
        <>
          <Account />
          <CloudSettings />
          <ul className="rows">
            <Row icon={<Download size={20} />} label="Ekspor cadangan" hint="Simpan berkas .json" onClick={exportData} />
            <Row icon={<Upload size={20} />} label="Pulihkan dari cadangan" onClick={() => file.current?.click()} />
            <Row icon={<Trash2 size={20} />} label="Hapus semua data" danger onClick={() => confirm('Hapus semua kebiasaan dan riwayat? Jika sudah masuk, data di cloud dan perangkat lain ikut terhapus. Ini tidak bisa dibatalkan.') && resetAll()} />
          </ul>
          <p className="muted">Cadangan memuat semua catatan, termasuk catatan Stop dan jam tidur.</p>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
        </>
      )}
    </div>
  );
}
