import { ask } from '../components/Dialog';
import { AiEntry } from '../components/AiEntry';
import { useState } from 'react';
import { DailyCheck, ModePick, StartDate, StopTools, type Mode } from '../components/Stop';
import { saveStop, useData } from '../lib/store';
import type { Stop } from '../lib/types';
import { Doa } from '../components/Doa';
import { toast } from '../components/Toaster';
import { DOA_ROKOK } from '../lib/doa';
import { parseAmount, rupiah } from '../lib/daily';
import { check, cleanDays, MILESTONES } from '../lib/pmo';

export function Smoke({ today }: { today: string }) {
  const state = useData().stops?.rokok;
  const [since, setSince] = useState(today);
  const [mode, setMode] = useState<Mode>('sudah');
  const [sticks, setSticks] = useState('');
  const [cost, setCost] = useState('');
  const save = (s: Omit<Stop, 'at'>) => saveStop('rokok', s);

  if (!state) return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop Merokok</h1></header>
      <AiEntry topic="rokok" title="Ngobrol dengan coach" sub="Bahas pemicu dan langkah berikutnya" hint="Cerita kapan biasanya kamu ingin merokok" />
      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const n = Math.round(Number(sticks));
        const value = parseAmount(cost);
        if (mode !== 'tidak' && (!(n > 0 && n <= 200) || !value)) return toast('Isi jumlah batang dan uangnya, mis. 12 dan 30rb.');
        save({ start: mode === 'sudah' ? since : today, mode: mode === 'sudah' ? undefined : mode, best: 0, slips: 0, reason: '', sticks: mode === 'tidak' ? 0 : n, cost: mode === 'tidak' ? 0 : value ?? 0 });
      }}>
        <p>Tersimpan di akunmu tanpa enkripsi.</p>
        <ModePick verb="merokok" value={mode} onChange={setMode} />
        {mode === 'sudah' && <StartDate value={since} today={today} onChange={setSince} />}
        {mode !== 'tidak' && <><label>Biasanya berapa batang sehari?<input value={sticks} onChange={(e) => setSticks(e.target.value)} inputMode="numeric" placeholder="12" /></label>
        <label>Berapa uang rokok sehari?<input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="30rb" /></label></>}
        <button className="primary">Mulai hitung</button>
      </form>
    </div>
  );

  const days = cleanDays(state, today);
  const next = MILESTONES.find((m) => m > days) ?? days + 100;
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop Merokok</h1></header>
      <AiEntry topic="rokok" title="Ngobrol dengan coach" sub="Bahas pemicu dan langkah berikutnya" hint="Cerita kapan biasanya kamu ingin merokok" />
      <DailyCheck verb="merokok" answer={state.log?.[today]} mode={state.mode} onAnswer={(ok) => save(check(state, today, ok))}
        onMode={(m) => save({ ...state, mode: m, start: m ? state.start : today })} />

      <section className="card pmo-count">
        <strong>{days}</strong>
        <p>hari tanpa rokok</p>
        <div className="bar"><i style={{ width: `${(days / next) * 100}%` }} /></div>
        <p className="muted">{next - days} hari lagi ke {next}. Terbaik: {Math.max(state.best, days)} hari.</p>
        {(state.cost ?? 0) > 0 && <div className="flows">
          <div className="in"><small>Uang tidak dibakar</small><b>{rupiah(days * (state.cost ?? 0))}</b></div>
          <div className="out"><small>Batang dihindari</small><b>{(days * (state.sticks ?? 0)).toLocaleString('id-ID')}</b></div>
        </div>}
      </section>

      <StopTools start={state.start} today={today} days={days} text="tanpa rokok" onStart={state.mode === 'belum' ? undefined : (start) => save({ ...state, start })} />

      <section className="card">
        <h2>Lagi pengen merokok?</h2>
        <ol className="urge">
          <li>Tunda 10 menit, keinginannya biasanya mereda.</li>
          <li>Minum air putih.</li>
          <li>Tarik napas perlahan dan alihkan perhatian.</li>
          <li>Hindari kopi atau tempat yang biasanya memicu.</li>
          <li>Buang persediaan rokok dan korek.</li>
          <li>Tanyakan dokter atau apoteker soal terapi pengganti nikotin, seperti permen karet atau patch.</li>
        </ol>
        <p className="muted">Doa memperkuat niat, tetapi nikotin juga membuat ketergantungan fisik. Bantuan medis meningkatkan peluang berhasil.</p>
      </section>

      <Doa list={DOA_ROKOK} own="Aku tidak membutuhkan rokok untuk menjalani hari ini. Aku sedang belajar mengendalikan keinginanku, bukan dikendalikan olehnya. Semoga Allah menguatkan langkahku untuk hidup lebih sehat." />

      <section className="card">
        <h2>Alasanku berhenti</h2>
        <textarea rows={3} maxLength={500} value={state.reason} aria-label="Alasanku berhenti" placeholder="Untuk kesehatan, keluarga, atau tabungan" onChange={(e) => save({ ...state, reason: e.target.value })} />
      </section>

      <button className="secondary" onClick={() => void ask('Catat merokok lagi dan mulai hitung dari hari ini?', { ok: 'Ya, catat' }).then((ok) => ok && save(check(state, today, false)))}>Aku merokok lagi</button>
      <p className="muted">Sekali gagal bukan berarti usahamu sia-sia. Butuh bantuan? Kementerian Kesehatan punya konseling berhenti merokok gratis di <a href="tel:08001776565">0800-177-6565</a> (Senin sampai Sabtu, 08.00-16.00 WIB), atau tanyakan di puskesmas.</p>
    </div>
  );
}
