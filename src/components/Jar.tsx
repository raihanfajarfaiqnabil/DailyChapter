import { ask } from './Dialog';
import { useState } from 'react';
import { toast } from './Toaster';
import { parseAmount, rupiah } from '../lib/daily';
import { balance } from '../lib/rewards';
import { addExpense, moveJar, setRate } from '../lib/store';
import type { Data } from '../lib/types';

export const jarTotal = (data: Data) => Object.values(data.buys ?? {}).reduce((n, b) => n + (b.rp ?? 0), 0);

export function Jar({ data, today }: { data: Data; today: string }) {
  const [rateText, setRateText] = useState('');
  const [use, setUse] = useState('');
  const rate = data.rate?.amount ?? 1000;
  const points = balance(data);
  const jar = jarTotal(data);
  return (
    <>
      <section className="card money-total">
        <small>Celengan hadiah</small>
        <strong>{rupiah(jar)}</strong>
        <p className="muted">100 poin = {rupiah(rate)}. Ini jatah jajan dari uangmu sendiri, aplikasi tidak mengirim uang.</p>
      </section>
      <section className="card">
        <h2>Tukar poin</h2>
        <div className="jar-buttons">
          {[100, 500, 1000].map((p) => (
            <button key={p} className="primary" disabled={p > points} onClick={async () => {
              const rp = Math.round((p / 100) * rate);
              if (!(await ask(`Tukar ${p} poin menjadi ${rupiah(rp)} di celengan?`, { ok: 'Tukar' }))) return;
              moveJar(p, rp, `Celengan ${rupiah(rp)}`);
              toast(`${rupiah(rp)} masuk celengan.`);
            }}>{p} poin</button>
          ))}
        </div>
      </section>
      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const v = parseAmount(use);
        if (!v || v > jar) return toast(v ? 'Celengan belum cukup.' : 'Contoh: 10rb');
        moveJar(0, -v, `Dipakai ${rupiah(v)}`);
        addExpense(v, 'Dari celengan hadiah', today);
        setUse('');
        toast('Tercatat di Keuangan. Nikmati!');
      }}>
        <input value={use} onChange={(e) => setUse(e.target.value)} placeholder="Pakai celengan, mis. 10rb" aria-label="Pakai dari celengan" />
        <button className="secondary" disabled={!jar}>Pakai</button>
      </form>
      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const v = parseAmount(rateText);
        if (!v || v > 100_000) return toast('Isi 1 sampai 100rb.');
        setRate(v);
        setRateText('');
      }}>
        <input value={rateText} onChange={(e) => setRateText(e.target.value)} placeholder="Nilai 100 poin, mis. 1000" aria-label="Nilai 100 poin" />
        <button className="secondary">Ubah nilai</button>
      </form>
    </>
  );
}
