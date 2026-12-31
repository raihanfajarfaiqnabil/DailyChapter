import { useCallback, useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { toast } from '../components/Toaster';
import { Blocker, EMPTY, readConfig, toDomain, type App, type BlockConfig } from '../lib/block';
import { isNative } from '../lib/native';
import { DOWNLOAD_PAGE } from '../lib/update';

const SOCIAL = ['instagram.com', 'tiktok.com', 'facebook.com', 'youtube.com', 'x.com'];

export function Block() {
  const [config, setConfig] = useState<BlockConfig>(EMPTY);
  const [granted, setGranted] = useState(false);
  const [apps, setApps] = useState<App[]>([]);
  const [find, setFind] = useState('');
  const [site, setSite] = useState('');
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await Blocker.status();
      setGranted(s.granted);
      setConfig(readConfig(s.config));
      setApps((await Blocker.listApps()).apps.sort((a, b) => a.name.localeCompare(b.name)));
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    if (!isNative) return;
    void load();
    const back = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [load]);

  const header = <header className="page-head"><h1>Blokir</h1></header>;
  if (!isNative || failed) return (
    <div className="page narrow">
      {header}
      <section className="card">
        <p>{failed ? 'Perbarui aplikasi untuk memakai fitur ini.' : 'Blokir aplikasi dan situs hanya bisa di aplikasi Android. Browser tidak diizinkan mengatur aplikasi lain.'}</p>
        <a className="primary" href={DOWNLOAD_PAGE}>Unduh aplikasi Android</a>
      </section>
    </div>
  );

  const locked = config.lockUntil > Date.now();
  const save = (next: Partial<BlockConfig>) => {
    const value = { ...config, ...next };
    setConfig(value);
    void Blocker.save({ config: JSON.stringify(value) });
  };
  // Saat terkunci hanya boleh menambah blokir, bukan mengurangi.
  const toggleApp = (id: string) => {
    const has = config.apps.includes(id);
    if (has && locked) return toast('Sedang dikunci. Belum bisa dibuka.');
    save({ apps: has ? config.apps.filter((a) => a !== id) : [...config.apps, id] });
  };
  const addSites = (list: string[]) => save({ sites: [...new Set([...config.sites, ...list])] });
  const lock = (minutes: number) => {
    if (!config.apps.length && !config.sites.length && !config.adult) return toast('Pilih dulu yang mau diblokir.');
    if (confirm(`Kunci blokir selama ${minutes} menit? Di dalam aplikasi ini tidak bisa dimatikan sebelum waktunya habis.`)) {
      save({ on: true, lockUntil: Date.now() + minutes * 60_000 });
    }
  };
  const shown = apps
    .filter((a) => a.name.toLowerCase().includes(find.toLowerCase()))
    .sort((a, b) => Number(config.apps.includes(b.id)) - Number(config.apps.includes(a.id)));

  return (
    <div className="page narrow">
      {header}

      {!granted && (
        <section className="card">
          <h2>Izin dibutuhkan</h2>
          <p>Supaya bisa memblokir, Android meminta izin aksesibilitas. Dengan izin itu DailyChapter melihat nama aplikasi yang dibuka dan alamat situs di browser. Tidak disimpan dan tidak dikirim ke mana pun.</p>
          <ol className="urge">
            <li>Ketuk Buka pengaturan.</li>
            <li>Pilih DailyChapter Blokir, lalu nyalakan.</li>
          </ol>
          <div className="stack">
            <button className="primary" onClick={() => void Blocker.openSettings()}>Buka pengaturan</button>
            <button className="secondary" onClick={() => void Blocker.openAppInfo()}>Tombolnya abu-abu? Buka Info aplikasi</button>
          </div>
          <p className="muted">Di Info aplikasi, ketuk titik tiga di pojok atas lalu Izinkan setelan terbatas.</p>
        </section>
      )}

      <section className="card">
        <label className="switch"><input type="checkbox" checked={config.on || locked} disabled={locked} onChange={(e) => save({ on: e.target.checked })} /> Blokir aktif</label>
        <div className="times">
          <label>Dari jam<input type="time" value={config.from} disabled={locked} onChange={(e) => save({ from: e.target.value })} /></label>
          <label>Sampai jam<input type="time" value={config.to} disabled={locked} onChange={(e) => save({ to: e.target.value })} /></label>
        </div>
        <p className="muted">{config.from && config.to ? 'Blokir hanya berlaku di rentang jam itu.' : 'Jam kosong berarti berlaku sepanjang hari.'}</p>
        {locked ? (
          <p className="locked"><Lock size={16} /> Terkunci sampai {new Date(config.lockUntil).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
        ) : (
          <div className="chips">
            {[25, 60, 120].map((m) => <button key={m} onClick={() => lock(m)}>Kunci {m} menit</button>)}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Situs</h2>
        <form className="task-form" onSubmit={(e) => {
          e.preventDefault();
          const domain = toDomain(site);
          if (!domain) return toast('Tulis alamat situs, mis. instagram.com');
          addSites([domain]);
          setSite('');
        }}>
          <input value={site} onChange={(e) => setSite(e.target.value)} inputMode="url" autoCapitalize="none" placeholder="instagram.com" aria-label="Alamat situs" />
          <button className="secondary">Tambah</button>
        </form>
        <ul className="site-list">
          {config.sites.map((s) => (
            <li key={s}>{s}<button aria-label={`Buka blokir ${s}`} disabled={locked} onClick={() => save({ sites: config.sites.filter((x) => x !== s) })}><X size={14} /></button></li>
          ))}
        </ul>
        <div className="chips"><button onClick={() => addSites(SOCIAL)}>+ Semua media sosial</button></div>
        <label className="switch"><input type="checkbox" checked={config.adult} disabled={locked && config.adult} onChange={(e) => save({ adult: e.target.checked })} /> Blokir situs dewasa</label>
        <p className="muted">Situs dewasa dikenali dari kata di alamatnya, jadi tidak semuanya pasti tertangkap.</p>
      </section>

      <section className="card">
        <h2>Aplikasi <small>{config.apps.length} dipilih</small></h2>
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Cari aplikasi" aria-label="Cari aplikasi" />
        <ul className="app-list">
          {shown.map((a) => (
            <li key={a.id}><label className="switch"><input type="checkbox" checked={config.apps.includes(a.id)} onChange={() => toggleApp(a.id)} /> {a.name}</label></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
