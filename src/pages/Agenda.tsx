import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { iconFor } from '../components/icons';
import { addDays, format } from '../lib/date';
import { getLog, isDue } from '../lib/stats';
import type { Data, Habit } from '../lib/types';

export function Agenda({ data, today, onNew, onEdit }: { data: Data; today: string; onNew: () => void; onEdit: (h: Habit) => void }) {
  const [picked, setPicked] = useState(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const date = days.includes(picked) ? picked : today;
  const due = data.habits.filter((h) => h.status === 'active' && isDue(data, h, date));
  const timed = due.filter((h) => h.reminder).sort((a, b) => a.reminder!.localeCompare(b.reminder!));
  const free = due.filter((h) => !h.reminder);
  const now = new Date().toTimeString().slice(0, 5);
  const next = date === today ? timed.find((h) => h.reminder! >= now && !getLog(data, h.id, date)) : undefined;

  const item = (h: Habit) => {
    const Icon = iconFor(h.icon);
    const done = getLog(data, h.id, date)?.done;
    return (
      <li key={h.id} className={`${h.kind}${done ? ' done' : ''}${next === h ? ' next' : ''}`}>
        <time>{h.reminder ?? ''}</time>
        <button onClick={() => onEdit(h)} aria-label={`Ubah jadwal ${h.name}`}>
          <span className="habit-icon"><Icon size={20} /></span>
          <span className="habit-text">
            <strong>{h.name}</strong>
            <small>{done ? 'Selesai' : next === h ? 'Berikutnya' : h.reminder ? 'Diingatkan' : 'Kapan saja'}</small>
          </span>
          {done && <Check size={18} />}
        </button>
      </li>
    );
  };

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>Jadwal</h1>
        <button className="primary" onClick={onNew}><Plus size={18} /> Tambah</button>
      </header>
      <nav className="daypick" aria-label="Tujuh hari ke depan">
        {days.map((d) => (
          <button key={d} aria-pressed={d === date} onClick={() => setPicked(d)} aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}>
            <small>{format(d, { weekday: 'short' })}</small>
            <span>{format(d, { day: 'numeric' })}</span>
          </button>
        ))}
      </nav>
      {!due.length && <p className="muted">Tidak ada jadwal di hari ini.</p>}
      {timed.length > 0 && <ol className="timeline">{timed.map(item)}</ol>}
      {free.length > 0 && (
        <>
          <h2>Tanpa jam</h2>
          <ol className="timeline free">{free.map(item)}</ol>
        </>
      )}
    </div>
  );
}
