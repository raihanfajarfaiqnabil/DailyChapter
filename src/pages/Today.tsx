import { useState, type CSSProperties } from 'react';
import { BellRing, Camera, Plus, ScanText, Timer } from 'lucide-react';
import { HabitRow } from '../components/HabitRow';
import { Journal } from '../components/Journal';
import { OpenBook } from '../components/OpenBook';
import { TemplateList } from '../components/TemplateList';
import { addDays, daysBetween, format, greeting } from '../lib/date';
import { daySummary, getLog, isDue, levelInfo, totalXp, XP_PER_DONE } from '../lib/stats';
import type { Data, Habit, Kind } from '../lib/types';

export function Today({ data, today, onNew }: { data: Data; today: string; onNew: (preset?: Partial<Habit>) => void }) {
  const [picked, setPicked] = useState(today);
  // Tujuh hari terakhir bisa diisi susulan.
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const date = week.includes(picked) ? picked : today;

  // Urut menurut jam, agar daftar terbaca sebagai alur hari.
  const due = data.habits
    .filter((h) => isDue(data, h, date) || getLog(data, h.id, date))
    .sort((a, b) => (a.reminder || '99').localeCompare(b.reminder || '99'));
  const { done, total } = daySummary(data, date);
  const chapter = Math.max(1, daysBetween(data.createdAt, date) + 1);
  const lv = levelInfo(totalXp(data));
  const todayXp = Object.entries(data.logs).filter(([k, l]) => k.endsWith(`|${today}`) && l.done).length * XP_PER_DONE;
  const noReminder = data.habits.length > 0 && !data.habits.some((h) => h.reminder);

  const groups: [Kind, string][] = [['build', 'Rutinitas'], ['reduce', 'Yang dikurangi']];

  return (
    <div className="page today">
      <header className="hello">
        <div>
          <h1>{greeting(new Date().getHours())}{data.name && `, ${data.name}`}</h1>
          <p>{format(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        {data.habits.length > 0 && <button className="add-new" onClick={() => onNew()} aria-label="Kebiasaan baru"><Plus size={26} /></button>}
      </header>

      <nav className="week" aria-label="Tujuh hari terakhir">
        {week.map((d) => {
          const s = daySummary(data, d);
          return (
            <button key={d} aria-pressed={d === date} onClick={() => setPicked(d)}
              aria-label={`${format(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.done} dari ${s.total} selesai`}>
              <small>{format(d, { weekday: 'short' })}</small>
              <span style={{ '--fill': s.total ? s.done / s.total : 0 } as CSSProperties}>{format(d, { day: 'numeric' })}</span>
            </button>
          );
        })}
      </nav>

      {!data.habits.length ? (
        <div className="empty">
          <OpenBook />
          <h2>Bab pertama masih kosong</h2>
          <p>Mulai dari satu kebiasaan kecil. Pilih contoh di bawah atau tulis sendiri.</p>
          <a className="scan-link" href="#/scan"><ScanText size={20} /><span><strong>Scan teks</strong><small>Tempel daftar, jadi kebiasaan otomatis</small></span></a>
          <a className="scan-link" href="#/produk"><Camera size={20} /><span><strong>Scan foto produk</strong><small>Foto skincare, jadi urutan pagi dan malam</small></span></a>
          <TemplateList onPick={onNew} />
          <button className="primary" onClick={() => onNew()}>Tulis kebiasaan sendiri</button>
        </div>
      ) : (
        <div className="columns">
          <section aria-label="Kebiasaan hari ini">
            <div className="hero">
              <small>Bab {chapter}</small>
              <p aria-live="polite">
                {!total ? (done ? `${done} selesai` : 'Hari ini longgar')
                  : done === total ? 'Semua selesai. Bab ini lengkap.' : `${done} dari ${total} selesai`}
              </p>
              {total > 0 && <div className="segments" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}</div>}
            </div>

            {noReminder && (
              <a className="banner" href="#/jadwal">
                <BellRing size={30} aria-hidden="true" />
                <span><strong>Pasang pengingat</strong><small>Supaya rutinitas tidak terlewat.</small></span>
                <b>Atur</b>
              </a>
            )}

            {groups.map(([kind, title]) => {
              const list = due.filter((h) => h.kind === kind);
              return list.length ? (
                <div key={kind}>
                  <div className="section-head"><h2>{title}</h2><a href="#/kebiasaan">Lihat semua</a></div>
                  <ul className="list flow">{list.map((h) => <HabitRow key={h.id} data={data} habit={h} date={date} today={today} />)}</ul>
                </div>
              ) : null;
            })}
          </section>

          <aside>
            <a className="quick" href="#/produk"><Camera size={20} /><span>Scan produk skincare</span></a>
            <a className="quick" href="#/fokus"><Timer size={20} /><span>Timer fokus</span></a>
            <Journal key={date} data={data} date={date} />
            <section className="level">
              <span className="medal" aria-hidden="true">{lv.level}</span>
              <h2>Level {lv.level}</h2>
              <div className="bar"><i style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
              <p className="muted">{todayXp} XP hari ini, {lv.need - lv.into} XP lagi ke level {lv.level + 1}.</p>
            </section>
          </aside>
        </div>
      )}

    </div>
  );
}
