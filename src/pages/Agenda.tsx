import { AiEntry } from '../components/AiEntry';
import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { CalendarPanel } from '../components/CalendarPanel';
import { iconFor, toneFor } from '../components/icons';
import { addDays, format } from '../lib/date';
import { getLog, isDue } from '../lib/stats';
import { countdown, timesOf } from '../lib/times';
import type { Data, Habit } from '../lib/types';

export function Agenda({ data, today, onNew, onEdit }: { data: Data; today: string; onNew: () => void; onEdit: (h: Habit) => void }) {
  const [picked, setPicked] = useState(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const date = days.includes(picked) ? picked : today;
  const due = data.habits.filter((h) => h.status === 'active' && isDue(data, h, date));
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  const timed = due.flatMap((h) => timesOf(h).map((time) => ({ h, time }))).sort((a, b) => a.time.localeCompare(b.time));
  const free = due.filter((h) => !h.reminder);
  const clock = now.toTimeString().slice(0, 5);
  const next = date === today ? timed.find((x) => x.time >= clock && !getLog(data, x.h.id, date)) : undefined;
  const nextAt = next && new Date(now);
  nextAt?.setHours(Number(next!.time.slice(0, 2)), Number(next!.time.slice(3)), 0, 0);

  const item = (h: Habit, time = '') => {
    const Icon = iconFor(h.icon);
    const done = getLog(data, h.id, date)?.done;
    const isNext = !!next && next.h === h && next.time === time;
    return (
      <li key={h.id + time} className={`${h.kind}${done ? ' done' : ''}${isNext ? ' next' : ''}`}>
        <time>{time}</time>
        <button onClick={() => onEdit(h)} aria-label={`Ubah jadwal ${h.name} ${time}`}>
          <span className={`habit-icon ${toneFor(h.icon)}`}><Icon size={20} /></span>
          <span className="habit-text">
            <strong>{h.name}</strong>
            <small>{done ? 'Selesai' : isNext ? `Berikutnya, ${countdown(now, nextAt!)}` : time ? 'Diingatkan' : 'Kapan saja'}</small>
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
      <AiEntry topic="jadwal" title="Susun jadwal dengan AI" hint="Ceritakan kegiatanmu, misalnya: gym tiap Senin dan Rabu jam 17" />
      <nav className="daypick" aria-label="Tujuh hari ke depan">
        {days.map((d) => (
          <button key={d} aria-pressed={d === date} onClick={() => setPicked(d)} aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}>
            <small>{format(d, { weekday: 'short' })}</small>
            <span>{format(d, { day: 'numeric' })}</span>
          </button>
        ))}
      </nav>
      {!due.length && <p className="muted">Tidak ada jadwal di hari ini.</p>}
      {next && (
        <div className="alarm-clock" role="timer">
          <b>{next.time}</b>
          <span><strong>{next.h.name}</strong>{countdown(now, nextAt!)}</span>
        </div>
      )}
      {timed.length > 0 && <ol className="timeline">{timed.map((x) => item(x.h, x.time))}</ol>}
      <CalendarPanel data={data} today={today} />
      {free.length > 0 && (
        <>
          <h2>Tanpa jam</h2>
          <ol className="timeline free">{free.map((h) => item(h))}</ol>
        </>
      )}
    </div>
  );
}
