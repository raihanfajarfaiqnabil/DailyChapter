import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { interval, timesOf, withTimes } from '../lib/times';
import type { Habit } from '../lib/types';

export function TimesEditor({ habit, onChange }: { habit: Habit; onChange: (patch: Partial<Habit>) => void }) {
  const times = timesOf(habit);
  const [draft, setDraft] = useState('12:00');
  const [from, setFrom] = useState('08:00');
  const [to, setTo] = useState('20:00');
  const [every, setEvery] = useState(120);
  const set = (list: string[]) => list.length && onChange(withTimes(list));

  return (
    <>
      <ul className="times">
        {times.map((t) => (
          <li key={t}>
            <b>{t}</b>
            {times.length > 1 && (
              <button type="button" className="icon-btn" onClick={() => set(times.filter((x) => x !== t))} aria-label={`Hapus jam ${t}`}><X size={15} /></button>
            )}
          </li>
        ))}
      </ul>
      <div className="add-time">
        <label>Jam dan menit
          <input type="time" value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button type="button" className="secondary" onClick={() => draft && set([...times, draft])}><Plus size={16} /> Tambah jam</button>
      </div>
      <details>
        <summary>Ulangi tiap beberapa jam</summary>
        <div className="row2">
          <label>Dari<input type="time" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Sampai<input type="time" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <label>Setiap
          <select value={every} onChange={(e) => setEvery(Number(e.target.value))}>
            {[30, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} menit` : `${m / 60} jam`}</option>)}
          </select>
        </label>
        <button type="button" className="secondary" onClick={() => from && to && set(interval(from, to, every))}>Pakai jadwal ini</button>
      </details>
    </>
  );
}
