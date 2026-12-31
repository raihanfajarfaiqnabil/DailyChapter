import { useState } from 'react';
import { Doa } from '../components/Doa';
import { toast } from '../components/Toaster';
import { DOA_ROKOK } from '../lib/doa';
import { parseAmount, rupiah } from '../lib/daily';
import { cleanDays, loadSmoke, MILESTONES, saveSmoke, slip, type Smoke as State } from '../lib/pmo';

export function Smoke({ today }: { today: string }) {
  const [state, setState] = useState<State | null>(loadSmoke);
  const [sticks, setSticks] = useState('');
  const [cost, setCost] = useState('');
  const save = (s: State) => {
    saveSmoke(s);
    setState(s);
  };

  if (!state) return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop Merokok</h1></header>
      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const n = Math.round(Number(sticks));
        const value = parseAmount(cost);
        if (!(n > 0 && n <= 200) || !value) return toast('Isi jumlah batang dan uangnya, mis. 12 dan 30rb.');
        save({ start: today, best: 0, slips: 0, reason: '', sticks: n, cost: value });
      }}>
        <p>Catatan ini pribadi. Cadangan terenkripsinya bisa dinyalakan di Profil.</p>
        <label>Biasanya berapa batang sehari?<input value={sticks} onChange={(e) => setSticks(e.target.value)} inputMode="numeric" placeholder="12" /></label>
        <label>Berapa uang rokok sehari?<input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="30rb" /></label>
        <button className="primary">Berhenti mulai hari ini</button>
      </form>
    </div>
  );

  const days = cleanDays(state, today);
  const next = MILESTONES.find((m) => m > days) ?? days + 100;
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop Merokok</h1></header>
      <section className="card pmo-count">
        <strong>{days}</strong>
        <p>hari tanpa rokok</p>
        <div className="bar"><i style={{ width: `${(days / next) * 100}%` }} /></div>
        <p className="muted">{next - days} hari lagi ke {next}. Terbaik: {Math.max(state.best, days)} hari.</p>
        <div className="flows">
          <div className="in"><small>Uang tidak dibakar</small><b>{rupiah(days * state.cost)}</b></div>
          <div className="out"><small>Batang dihindari</small><b>{(days * state.sticks).toLocaleString('id-ID')}</b></div>
        </div>
      </section>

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

      <button className="secondary" onClick={() => confirm('Catat merokok lagi dan mulai hitung dari hari ini?') && save(slip(state, today))}>Aku merokok lagi</button>
      <p className="muted">Sekali gagal bukan berarti usahamu sia-sia. Butuh bantuan? Kementerian Kesehatan punya konseling berhenti merokok gratis di <a href="tel:08001776565">0800-177-6565</a> (Senin sampai Sabtu, 08.00-16.00 WIB), atau tanyakan di puskesmas.</p>
    </div>
  );
}
