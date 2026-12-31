import { useCallback, useEffect, useState } from 'react';
import { toast } from '../components/Toaster';
import { addDays, format } from '../lib/date';
import { isNative } from '../lib/native';
import { detectNights, duration, loadNights, manualNight, mergeNights, saveNights, Sleep, type Nights } from '../lib/sleep';

const clock = (ms: number) => new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export function Tidur({ today }: { today: string }) {
  const [nights, setNights] = useState<Nights>(loadNights);
  const [access, setAccess] = useState<'granted' | 'ask' | 'none'>('none');
  const [bed, setBed] = useState('');
  const [wake, setWake] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await Sleep.events();
      setAccess(r.granted ? 'granted' : r.supported ? 'ask' : 'none');
      if (!r.granted) return;
      const next = mergeNights(loadNights(), detectNights(r.events, today));
      saveNights(next);
      setNights(next);
    } catch {
      setAccess('none'); // APK lama belum punya pendeteksinya.
    }
  }, [today]);
  useEffect(() => {
    if (!isNative) return;
    void load();
    const back = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [load]);

  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const logged = week.map((d) => nights[d]).filter(Boolean);
  const average = logged.length ? logged.reduce((n, x) => n + x.end - x.start, 0) / logged.length : 0;
  const last = nights[today];

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Tidur</h1></header>

      <section className="card pmo-count">
        <p className="muted">Tadi malam</p>
        <strong className="sleep-big">{last ? duration(last.end - last.start) : 'Belum ada'}</strong>
        {last && <p>{clock(last.start)} sampai {clock(last.end)}{last.manual ? ' (diisi sendiri)' : ' (perkiraan)'}</p>}
        {average > 0 && <p className="muted">Rata-rata {duration(average)} dari {logged.length} malam</p>}
      </section>

      {access === 'ask' && (
        <section className="card">
          <h2>Deteksi otomatis</h2>
          <p>Beri izin Akses penggunaan agar DailyChapter bisa membaca kapan layar HP mati dan menyala. Data tidurmu pribadi: hanya dicadangkan, terenkripsi, bila kamu menyalakannya di Profil.</p>
          <button className="primary" onClick={() => void Sleep.openSettings()}>Beri izin</button>
        </section>
      )}
      {!isNative && <p className="muted">Deteksi otomatis hanya ada di aplikasi Android. Di web, isi sendiri di bawah.</p>}

      <section className="card">
        <h2>7 malam terakhir</h2>
        <ul className="sleep-week">
          {week.map((d) => {
            const n = nights[d];
            const hours = n ? (n.end - n.start) / 3_600_000 : 0;
            return (
              <li key={d}>
                <span>{format(d, { weekday: 'short' })}</span>
                <span className="bar"><i style={{ width: `${Math.min(100, (hours / 10) * 100)}%` }} /></span>
                <b>{n ? duration(n.end - n.start) : '-'}</b>
              </li>
            );
          })}
        </ul>
      </section>

      <form className="card" onSubmit={(e) => {
        e.preventDefault();
        if (!bed || !wake || bed === wake) return toast('Isi jam tidur dan jam bangun.');
        const next = { ...nights, [today]: manualNight(today, bed, wake) };
        saveNights(next);
        setNights(next);
        toast('Jam tidur disimpan.');
      }}>
        <h2>Isi atau koreksi tadi malam</h2>
        <div className="times">
          <label>Tidur<input type="time" value={bed} onChange={(e) => setBed(e.target.value)} /></label>
          <label>Bangun<input type="time" value={wake} onChange={(e) => setWake(e.target.value)} /></label>
        </div>
        <button className="secondary">Simpan</button>
      </form>
      <p className="muted">Angka otomatis dihitung dari lamanya layar mati, jadi bisa meleset kalau HP tidak dipakai padahal kamu belum tidur.</p>
    </div>
  );
}
