import { useState } from 'react';
import { BACAAN, JADWAL_AMALAN, SETELAH_SALAT, type Bacaan } from '../lib/bacaan';
import { burst } from '../lib/fx';

const Text = ({ b }: { b: Bacaan }) => (
  <>
    <p className="arab" lang="ar" dir="rtl">{b.arab}</p>
    <p className="latin">{b.latin}</p>
    <p className="muted">{b.meaning}</p>
    {b.source && <small>{b.source}</small>}
  </>
);

/** Zikir setelah salat, dibimbing satu per satu: ketuk untuk menghitung. */
function Guided() {
  const [step, setStep] = useState(-1);
  const [count, setCount] = useState(0);
  const start = () => { setStep(0); setCount(0); };
  const item = SETELAH_SALAT[step];
  if (!item)
    return (
      <section className="card">
        <h2>Zikir setelah salat</h2>
        <p className="muted">{step < 0 ? 'Dibimbing satu per satu sampai selesai.' : 'Selesai. Semoga diterima.'}</p>
        <button className="primary" onClick={start}>{step < 0 ? 'Mulai zikir' : 'Ulangi'}</button>
      </section>
    );
  const goal = item.times ?? 1;
  const tap = () => {
    navigator.vibrate?.(count + 1 >= goal ? [40, 40, 40] : 15);
    if (count + 1 < goal) return setCount(count + 1);
    if (step + 1 === SETELAH_SALAT.length) burst('Zikir selesai');
    setStep(step + 1);
    setCount(0);
  };
  return (
    <section className="card guided" aria-label="Zikir setelah salat">
      <h2>{item.title} <small>{step + 1} dari {SETELAH_SALAT.length}</small></h2>
      <div key={step} className="guided-text"><Text b={item} /></div>
      <button className="guided-tap" onClick={tap} aria-label={`Hitung ${item.title}`}><strong key={count}>{count}</strong><small>dari {goal}</small></button>
      <button className="link" onClick={() => setStep(-1)}>Berhenti</button>
    </section>
  );
}

export function BacaanList() {
  return (
    <>
      <Guided />
      {BACAAN.map(([group, list]) => (
        <section className="card bacaan" key={group}>
          <h2>{group}</h2>
          {list.map((b) => (
            <details key={b.title}>
              <summary>{b.title}{b.times ? <small>{b.times} kali</small> : null}</summary>
              <Text b={b} />
            </details>
          ))}
        </section>
      ))}
      <section className="card bacaan">
        <h2>Jadwal amalan harian</h2>
        <dl>{JADWAL_AMALAN.map(([time, what]) => <div key={time}><dt>{time}</dt><dd>{what}</dd></div>)}</dl>
        <p className="muted">Mulai dengan konsisten dan pahami artinya. Jangan sampai mengejar jumlah mengurangi kualitas salat.</p>
      </section>
    </>
  );
}
