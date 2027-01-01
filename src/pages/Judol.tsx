import { ask } from '../components/Dialog';
import { AiEntry } from '../components/AiEntry';
import { useState } from 'react';
import { DailyCheck, ModePick, StartDate, StopTools, type Mode } from '../components/Stop';
import { saveStop, useData } from '../lib/store';
import type { Stop } from '../lib/types';
import { Doa } from '../components/Doa';
import { toast } from '../components/Toaster';
import { parseAmount, rupiah } from '../lib/daily';
import { DOA_JUDOL } from '../lib/doa';
import { check, cleanDays, MILESTONES } from '../lib/pmo';

const ACTIONS = [
  'Hapus semua aplikasi dan bookmark situs slot.',
  'Jangan deposit lagi, termasuk untuk mengejar kekalahan.',
  'Blokir akses rekening atau dompet digital ke situs judi.',
  'Jangan menyimpan saldo khusus untuk bermain.',
  'Alihkan uang deposit ke tabungan.',
  'Kalau sulit berhenti, minta orang tepercaya ikut mengawasi keuanganmu sementara.',
];

export function Judol({ today }: { today: string }) {
  const state = useData().stops?.judol;
  const [since, setSince] = useState(today);
  const [mode, setMode] = useState<Mode>('sudah');
  const [cost, setCost] = useState('');
  const save = (s: Omit<Stop, 'at'>) => saveStop('judol', s);
  const header = <>
    <header className="page-head"><h1>Stop Judol</h1></header>
    <AiEntry topic="judol" title="Ngobrol dengan coach" sub="Bahas pemicu dan langkah berikutnya" hint="Cerita apa yang bikin ingin main lagi" />
  </>;

  if (!state) return (
    <div className="page narrow">
      {header}
      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const value = cost.trim() ? parseAmount(cost) : 0;
        if (value === null) return toast('Jumlahnya belum terbaca. Contoh: 50rb.');
        save({ start: mode === 'sudah' ? since : today, mode: mode === 'sudah' ? undefined : mode, best: 0, slips: 0, reason: '', cost: value, done: [] });
      }}>
        <p>Tersimpan di akunmu tanpa enkripsi.</p>
        <ModePick verb="main judol" value={mode} onChange={setMode} />
        {mode === 'sudah' && <StartDate value={since} today={today} onChange={setSince} />}
        <label>Rata-rata deposit per hari (boleh kosong)<input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="50rb" /></label>
        <button className="primary">Mulai catat</button>
      </form>
      <Doa list={DOA_JUDOL} />
    </div>
  );

  const days = cleanDays(state, today);
  const next = MILESTONES.find((m) => m > days) ?? days + 100;
  return (
    <div className="page narrow">
      {header}
      <DailyCheck verb="main judol" answer={state.log?.[today]} mode={state.mode} onAnswer={(ok) => save(check(state, today, ok))}
        onMode={(m) => save({ ...state, mode: m, start: m ? state.start : today })} />

      <section className="card pmo-count">
        <strong>{days}</strong>
        <p>hari tanpa judi, 0 deposit</p>
        <div className="bar"><i style={{ width: `${(days / next) * 100}%` }} /></div>
        <p className="muted">{next - days} hari lagi ke {next}. Terbaik: {Math.max(state.best, days)} hari.</p>
        {(state.cost ?? 0) > 0 && (
          <div className="flows single"><div className="in"><small>Uang yang tidak hilang (perkiraan)</small><b>{rupiah(days * (state.cost ?? 0))}</b></div></div>
        )}
      </section>

      <StopTools start={state.start} today={today} days={days} text="tanpa judi, 0 deposit" onStart={state.mode === 'belum' ? undefined : (start) => save({ ...state, start })} />

      <section className="card">
        <h2>Lagi ingin main?</h2>
        <p>Uang yang sudah kalah tidak perlu dikejar lewat slot. Berhenti sekarang menghentikan kerugian berikutnya. Tunda 10 menit, ambil wudhu, dan jauhkan HP.</p>
        <a className="secondary" href="#/blokir">Blokir situs judi di HP ini</a>
      </section>

      <section className="card tasks">
        <h2>Tindakan nyata</h2>
        <ul>
          {ACTIONS.map((a, i) => (
            <li key={a}><label className="switch"><input type="checkbox" checked={(state.done ?? []).includes(i)}
              onChange={() => save({ ...state, done: (state.done ?? []).includes(i) ? (state.done ?? []).filter((x) => x !== i) : [...(state.done ?? []), i] })} /> {a}</label></li>
          ))}
        </ul>
      </section>

      <Doa list={DOA_JUDOL} />

      <section className="card">
        <h2>Janjiku</h2>
        <p>“Saya tidak akan mempertaruhkan uang, masa depan, dan ketenangan hidup hanya demi kemenangan yang tidak pasti. Saya memilih rezeki halal dan kehidupan yang lebih baik.”</p>
        <textarea rows={3} maxLength={500} value={state.reason} aria-label="Alasanku berhenti" placeholder="Tambahkan alasanmu sendiri" onChange={(e) => save({ ...state, reason: e.target.value })} />
      </section>

      <button className="secondary wide" onClick={() => void ask('Catat bermain lagi dan mulai hitung dari hari ini?', { ok: 'Ya, catat' }).then((ok) => ok && save(check(state, today, false)))}>Aku bermain lagi</button>
      <p className="muted">Gagal sekali bukan alasan menyerah. Kalau sudah berutang atau sulit berhenti, ceritakan pada keluarga, dan psikolog atau konselor bisa membantu.</p>
    </div>
  );
}
