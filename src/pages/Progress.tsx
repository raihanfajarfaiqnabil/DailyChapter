import { useState } from 'react';
import { WeekCard } from '../components/WeekCard';
import { MOODS } from '../lib/summary';
import { Capsules } from '../components/Capsules';
import { Badges } from '../components/Badges';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, daysBetween, format, toKey, fromKey, weekStart, weekday } from '../lib/date';
import { daySummary, getLog, rate, streak, totalXp } from '../lib/stats';
import type { Data } from '../lib/types';

const monthStart = (key: string) => `${key.slice(0, 7)}-01`;
const shiftMonth = (key: string, n: number) => {
  const d = fromKey(monthStart(key));
  d.setMonth(d.getMonth() + n);
  return toKey(d);
};
const pct = (v: number | null) => (v === null ? '–' : `${v}%`);

export function Progress({ data, today }: { data: Data; today: string }) {
  const [month, setMonth] = useState(monthStart(today));
  const [picked, setPicked] = useState(today);

  const length = daysBetween(month, shiftMonth(month, 1));
  const blanks = (weekday(month) + 6) % 7;

  // Dibandingkan pada rentang yang sama panjang agar adil.
  const ws = weekStart(today);
  const ms = monthStart(today);
  const prevMs = shiftMonth(today, -1);
  const prevMonthEnd = [addDays(prevMs, daysBetween(ms, today)), addDays(ms, -1)].sort()[0];
  const compare = [
    { label: 'Minggu ini', now: rate(data, ws, today), before: rate(data, addDays(ws, -7), addDays(today, -7)), vs: 'minggu lalu' },
    { label: 'Bulan ini', now: rate(data, ms, today), before: rate(data, prevMs, prevMonthEnd), vs: 'bulan lalu' },
  ];

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const from = addDays(ws, (i - 7) * 7);
    const to = [addDays(from, 6), today].sort()[0];
    return { from, value: rate(data, from, to) };
  });

  const habits = data.habits.map((h) => ({ h, s: streak(data, h, today), done: Object.entries(data.logs).filter(([k, l]) => k.startsWith(`${h.id}|`) && l.done).length }));
  const best = habits.reduce((a, b) => (b.s.best > (a?.s.best ?? 0) ? b : a), undefined as (typeof habits)[number] | undefined);

  const history = data.habits
    .map((h) => ({ h, log: getLog(data, h.id, picked) }))
    .flatMap(({ h, log }) => (log ? [{ h, log }] : []));

  return (
    <div className="page">
      <header className="page-head"><h1>Progres</h1></header>

      <Capsules data={data} today={today} />

      <div className="stats">
        {compare.map((c) => (
          <div key={c.label}>
            <span>{c.label}</span>
            <strong>{pct(c.now)}</strong>
            <small>{c.now === null || c.before === null ? `Belum ada pembanding ${c.vs}` : c.now === c.before ? `Sama dengan ${c.vs}` : `${c.now > c.before ? 'Naik' : 'Turun'} ${Math.abs(c.now - c.before)} poin dari ${c.vs}`}</small>
          </div>
        ))}
        <div><span>Streak terbaik</span><strong>{best?.s.best ?? 0}</strong><small>{best ? `${best.s.unit}, ${best.h.name}` : 'Belum ada'}</small></div>
        <div><span>Total XP</span><strong>{totalXp(data)}</strong><small>10 XP tiap kebiasaan selesai</small></div>
      </div>

      <WeekCard data={data} today={today} />

      <Badges data={data} today={today} />

      <div className="columns even">
        <section className="panel">
          <div className="cal-head">
            <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Bulan sebelumnya"><ChevronLeft size={20} /></button>
            <h2>{format(month, { month: 'long', year: 'numeric' })}</h2>
            <button className="icon-btn" disabled={month >= ms} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Bulan berikutnya"><ChevronRight size={20} /></button>
          </div>
          <div className="calendar">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <small key={d}>{d}</small>)}
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length }, (_, i) => {
              const d = addDays(month, i);
              const s = daySummary(data, d);
              const level = d > today || !s.done ? 0 : Math.ceil((s.done / s.total) * 3);
              return (
                <button key={d} className={`l${level}${d === today ? ' now' : ''}`} disabled={d > today} aria-pressed={d === picked}
                  onClick={() => setPicked(d)} aria-label={`${format(d, { day: 'numeric', month: 'long' })}: ${s.done} dari ${s.total} selesai`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <h3>{format(picked, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          {history.length ? (
            <ul className="facts">
              {history.map(({ h, log }) => <li key={h.id}><span>{h.name}</span><b>{log.done ? 'Selesai' : log.slip ? 'Terpeleset' : `${log.count} dari ${h.steps?.length ?? h.target}`}</b></li>)}
            </ul>
          ) : <p className="muted">Tidak ada catatan di hari ini.</p>}
          {(data.notes?.[picked]?.text || !!data.notes?.[picked]?.mood) && (
            <p className="note">{data.notes[picked].mood ? <b>{MOODS[data.notes[picked].mood! - 1]}. </b> : null}{data.notes[picked].text}</p>
          )}
        </section>

        <section className="panel">
          <h2>Konsistensi 8 minggu</h2>
          <ol className="chart">
            {weeks.map((w) => (
              <li key={w.from} className={w.from === ws ? 'now' : ''} aria-label={`Minggu ${format(w.from, { day: 'numeric', month: 'long' })}: ${w.value === null ? 'tidak ada data' : `${w.value}%`}`}>
                <b>{w.value === null ? '' : w.value}</b>
                <span><i style={{ height: `${w.value ?? 0}%` }} /></span>
                <small>{format(w.from, { day: 'numeric', month: 'numeric' })}</small>
              </li>
            ))}
          </ol>
          <p className="muted">Persentase jadwal yang selesai tiap minggu.</p>

          <h2>Per kebiasaan</h2>
          {habits.length ? (
            <ul className="facts">
              {habits.map(({ h, s, done }) => <li key={h.id}><span>{h.name}<small>{done} kali selesai, rekor {s.best} {s.unit}</small></span><b>{s.current} {s.unit}</b></li>)}
            </ul>
          ) : <p className="muted">Tambahkan kebiasaan untuk mulai melihat perkembangan.</p>}
        </section>
      </div>
    </div>
  );
}
