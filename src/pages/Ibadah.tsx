import { useState } from 'react';
import { Check, Trophy } from 'lucide-react';
import { Prayers } from '../components/Prayers';
import { addDays, format } from '../lib/date';
import { COUNTERS, EXTRAS, fullDays, ibadahPoints } from '../lib/ibadah';
import { setIbadah } from '../lib/store';
import type { Data } from '../lib/types';

export function Ibadah({ data, today }: { data: Data; today: string }) {
  const [picked, setPicked] = useState(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const date = week.includes(picked) ? picked : today;
  const get = (id: string) => data.ibadah?.[`${date}|${id}`]?.n ?? 0;
  const full = new Set(fullDays(data));

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Ibadah</h1></header>
      <p className="muted">{ibadahPoints(data, date, date)} poin di hari ini, {full.size} hari sholat lengkap</p>
      <nav className="ibadah-week" aria-label="Tujuh hari terakhir">
        {week.map((d) => (
          <button key={d} aria-pressed={d === date} className={full.has(d) ? 'full' : ''} onClick={() => setPicked(d)}
            aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}>
            <small>{format(d, { weekday: 'short' })}</small>{format(d, { day: 'numeric' })}
          </button>
        ))}
      </nav>

      <Prayers data={data} date={date} />

      {COUNTERS.map((c) => (
        <section key={c.id} className="card counter" aria-label={c.name}>
          <h2>{c.name}</h2>
          <p className="muted">{c.say}</p>
          <button className="tap" aria-label={`Tambah satu ${c.name}`} onClick={() => {
            navigator.vibrate?.(15);
            setIbadah(date, c.id, get(c.id) + 1);
          }}><strong>{get(c.id)}</strong><small>dari {c.goal}</small></button>
          <div className="bar"><i style={{ width: `${Math.min(100, (get(c.id) / c.goal) * 100)}%` }} /></div>
          <div className="water-buttons">
            <button className="secondary" onClick={() => setIbadah(date, c.id, get(c.id) + 33)}>+33</button>
            <button className="secondary" disabled={!get(c.id)} onClick={() => setIbadah(date, c.id, 0)}>Ulangi</button>
          </div>
        </section>
      ))}

      <section className="card tasks" aria-label="Amalan sunnah">
        <h2>Amalan sunnah</h2>
        <ul>
          {EXTRAS.map((e) => (
            <li key={e.id}>
              <button className="tick" aria-pressed={!!get(e.id)} aria-label={e.name} onClick={() => setIbadah(date, e.id, get(e.id) ? 0 : 1)}>{!!get(e.id) && <Check size={16} />}</button>
              <span>{e.name}</span><small>+{e.points}</small>
            </li>
          ))}
        </ul>
      </section>

      <div className="shortcuts"><a href="#/peringkat"><Trophy size={20} /> Peringkat</a></div>
    </div>
  );
}
