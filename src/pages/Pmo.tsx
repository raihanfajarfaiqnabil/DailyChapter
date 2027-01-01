import { ask } from '../components/Dialog';
import { AiEntry } from '../components/AiEntry';
import { useEffect, useState } from 'react';
import { DailyCheck, ModePick, StartDate, StopTools, type Mode } from '../components/Stop';
import { saveStop, useData } from '../lib/store';
import type { Stop } from '../lib/types';
import { Doa } from '../components/Doa';
import { DOA_PMO } from '../lib/doa';
import { check, cleanDays, MILESTONES } from '../lib/pmo';

const URGE = ['Baca istighfar: Astaghfirullah.', 'Baca QS. Ar-Ra’d ayat 28 di bawah.', 'Ambil wudhu.', 'Jauhkan HP dari jangkauan.', 'Berjalan atau bergerak 10 sampai 15 menit.'];

export function Pmo({ today }: { today: string }) {
  const state = useData().stops?.pmo;
  const [since, setSince] = useState(today);
  const [mode, setMode] = useState<Mode>('sudah');
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const save = (s: Omit<Stop, 'at'>) => saveStop('pmo', s);

  if (!state) return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop PMO</h1></header>
      <AiEntry topic="pmo" title="Ngobrol dengan coach" sub="Bahas pemicu dan langkah berikutnya" hint="Cerita apa yang biasanya jadi pemicunya" />
      <section className="card">
        <p>Hitung hari bersihmu. Pilih posisimu sekarang. Tersimpan di akunmu tanpa enkripsi.</p>
        <ModePick verb="PMO" value={mode} onChange={setMode} />
        {mode === 'sudah' && <StartDate value={since} today={today} onChange={setSince} />}
        <button className="primary" onClick={() => save({ start: mode === 'sudah' ? since : today, mode: mode === 'sudah' ? undefined : mode, best: 0, slips: 0, reason: '' })}>Mulai catat</button>
      </section>
    </div>
  );

  const days = cleanDays(state, today);
  const next = MILESTONES.find((m) => m > days) ?? days + 100;
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Stop PMO</h1></header>
      <AiEntry topic="pmo" title="Ngobrol dengan coach" sub="Bahas pemicu dan langkah berikutnya" hint="Cerita apa yang biasanya jadi pemicunya" />
      <DailyCheck verb="PMO" answer={state.log?.[today]} mode={state.mode} onAnswer={(ok) => save(check(state, today, ok))}
        onMode={(m) => save({ ...state, mode: m, start: m ? state.start : today })} />

      <section className="card pmo-count">
        <strong>{days}</strong>
        <p>hari bersih</p>
        <div className="bar"><i style={{ width: `${(days / next) * 100}%` }} /></div>
        <p className="muted">{next - days} hari lagi ke {next}. Terbaik: {Math.max(state.best, days)} hari.</p>
        <ul>{MILESTONES.map((m) => <li key={m} className={Math.max(state.best, days) >= m ? 'on' : ''}>{m}</li>)}</ul>
      </section>

      <StopTools start={state.start} today={today} days={days} text="bersih dari PMO" onStart={state.mode === 'belum' ? undefined : (start) => save({ ...state, start })} />

      <section className="card">
        <h2>Lagi ada dorongan?</h2>
        {left ? (
          <>
            <p className="urge-clock" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
            <p className="muted">Dorongan biasanya mereda. Lakukan salah satu:</p>
            <ol className="urge">{URGE.map((u) => <li key={u}>{u}</li>)}</ol>
            <button className="secondary" onClick={() => setLeft(0)}>Aku sudah tenang</button>
          </>
        ) : <button className="primary" onClick={() => setLeft(600)}>Tahan 10 menit</button>}
      </section>

      <Doa list={DOA_PMO} own="Ya Allah, kuatkanlah diriku dalam mengendalikan hawa nafsu. Jauhkan aku dari pornografi dan perbuatan yang Engkau larang. Bersihkan pikiranku, jaga pandanganku, dan teguhkan hatiku agar tidak kembali pada kebiasaan buruk." />

      <section className="card">
        <h2>Alasanku berhenti</h2>
        <textarea rows={3} maxLength={500} value={state.reason} aria-label="Alasanku berhenti" placeholder="Tulis untuk dibaca saat berat" onChange={(e) => save({ ...state, reason: e.target.value })} />
      </section>

      <button className="secondary" onClick={() => void ask('Catat terpeleset dan mulai hitung lagi dari hari ini?', { ok: 'Ya, catat' }).then((ok) => ok && save(check(state, today, false)))}>Aku terpeleset</button>
      <p className="muted">Satu kali gagal bukan alasan menyerah: kembali bertobat dan lanjutkan. Rekor terbaikmu tetap tersimpan. Kalau terasa sangat sulit dikendalikan atau mengganggu hidupmu, psikolog atau konselor bisa membantu.</p>
    </div>
  );
}
