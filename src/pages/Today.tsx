import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { iconFor } from '../components/icons';
import { OpenBook } from '../components/OpenBook';
import { Ring } from '../components/Ring';
import { addDays, daysBetween, format, greeting } from '../lib/date';
import { HabitRow } from '../components/HabitRow';
import { daySummary, getLog, isDue, levelInfo, streak, totalXp, XP_PER_DONE } from '../lib/stats';
import type { Data, Habit, Kind } from '../lib/types';

const STARTERS: Partial<Habit>[] = [
  { name: 'Minum air putih', icon: 'droplet', target: 8, unit: 'gelas', category: 'Kesehatan' },
  { name: 'Membaca 20 menit', icon: 'book', category: 'Belajar' },
  { name: 'Kurangi scrolling media sosial', icon: 'phone', kind: 'reduce', category: 'Produktivitas' },
];

export function Today({ data, today, onNew }: { data: Data; today: string; onNew: (preset?: Partial<Habit>) => void }) {
  const [picked, setPicked] = useState(today);
  // Tujuh hari terakhir bisa diisi susulan.
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const date = week.includes(picked) ? picked : today;

  const due = data.habits.filter((h) => isDue(data, h, date) || getLog(data, h.id, date));
  const { done, total } = daySummary(data, date);
  const chapter = Math.max(1, daysBetween(data.createdAt, date) + 1);
  const xp = totalXp(data);
  const lv = levelInfo(xp);
  const todayXp = Object.entries(data.logs).filter(([k, l]) => k.endsWith(`|${today}`) && l.done).length * XP_PER_DONE;
  const top = data.habits
    .filter((h) => h.status === 'active')
    .map((h) => ({ h, s: streak(data, h, today) }))
    .filter((x) => x.s.current > 0)
    .sort((a, b) => b.s.current - a.s.current)
    .slice(0, 3);

  const groups: [Kind, string][] = [['build', 'Yang dibangun'], ['reduce', 'Yang dikurangi']];
  const hello = greeting(new Date().getHours());

  return (
    <div className="page today">
      <header className="cover">
        <div className="ribbon" aria-hidden="true" />
        <div className="cover-top">
          <div>
            <p className="hello">{hello}{data.name && `, ${data.name}`}</p>
            <h1>Bab {chapter}</h1>
            <p className="date">{format(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <Ring value={total ? done / total : 0} label={`Progres: ${done} dari ${total}`} />
        </div>

        <nav className="week" aria-label="Tujuh hari terakhir">
          {week.map((d) => {
            const s = daySummary(data, d);
            return (
              <button key={d} aria-pressed={d === date} onClick={() => setPicked(d)}
                aria-label={`${format(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.done} dari ${s.total} selesai`}>
                <small>{format(d, { weekday: 'short' })}</small>
                <span>{format(d, { day: 'numeric' })}</span>
                <i style={{ '--fill': s.total ? s.done / s.total : 0 } as React.CSSProperties} />
              </button>
            );
          })}
        </nav>
      </header>

      <div className="columns">
        <section aria-label="Kebiasaan hari ini">
          {!data.habits.length ? (
            <div className="empty">
              <OpenBook />
              <h2>Bab pertama masih kosong</h2>
              <p>Mulai dari satu kebiasaan kecil. Pilih contoh di bawah atau tulis sendiri.</p>
              <ul>
                {STARTERS.map((p) => {
                  const Icon = iconFor(p.icon!);
                  return (
                    <li key={p.name}>
                      <button className={p.kind ?? 'build'} onClick={() => onNew(p)}>
                        <span className="habit-icon"><Icon size={20} /></span>{p.name}<ArrowRight className="go" size={18} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button className="primary" onClick={() => onNew()}>Tulis kebiasaan sendiri</button>
            </div>
          ) : (
            <>
              <div className="progress">
                <p aria-live="polite">
                  {!total ? (done ? `${done} selesai` : 'Tidak ada jadwal wajib hari ini.')
                    : done === total ? 'Semua selesai. Bab ini lengkap.' : `${done} dari ${total} selesai`}
                </p>
              </div>
              {groups.map(([kind, title]) => {
                const list = due.filter((h) => h.kind === kind);
                return list.length ? (
                  <div key={kind}>
                    <h2>{title}</h2>
                    <ul className="list">{list.map((h) => <HabitRow key={h.id} data={data} habit={h} date={date} today={today} />)}</ul>
                  </div>
                ) : null;
              })}
              {!due.length && <p className="muted">Hari ini longgar. Nikmati jedanya.</p>}
            </>
          )}
        </section>

        {data.habits.length > 0 && (
          <aside>
            <section className="level">
              <span className="medal" aria-hidden="true">{lv.level}</span>
              <h2>Level {lv.level}</h2>
              <div className="bar"><i style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
              <p className="muted">{todayXp} XP hari ini. {lv.need - lv.into} XP lagi ke level {lv.level + 1}.</p>
            </section>
            {top.length > 0 && (
              <section>
                <h2>Sedang beruntun</h2>
                <ul className="facts">{top.map(({ h, s }) => <li key={h.id}><span>{h.name}</span><b>{s.current} {s.unit}</b></li>)}</ul>
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
