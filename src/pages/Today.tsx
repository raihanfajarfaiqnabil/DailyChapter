import { useState } from 'react';
import { BellRing, CalendarClock, Wallet, MoonStar, ShieldCheck, Camera, Coins, Flame, Gift, ListChecks, Share2, Trophy, ScanText, Timer } from 'lucide-react';
import { HabitTile } from '../components/HabitTile';
import { CountUp } from '../components/CountUp';
import { balance, missions } from '../lib/rewards';
import { Journal } from '../components/Journal';
import { Tasks } from '../components/Tasks';
import { Water } from '../components/Water';
import { Prayers } from '../components/Prayers';
import { OpenBook } from '../components/OpenBook';
import { TemplateList } from '../components/TemplateList';
import { addDays, format, greeting } from '../lib/date';
import { daySummary, dayStreak, getLog, isDue, levelInfo, totalXp, XP_PER_DONE } from '../lib/stats';
import type { Data, Habit } from '../lib/types';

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
  const lv = levelInfo(totalXp(data));
  const run = dayStreak(data, today);
  const claimable = missions(data, today).filter((m) => !m.claimed && m.value >= m.goal).length;
  const todayXp = Object.entries(data.logs).filter(([k, l]) => k.endsWith(`|${today}`) && l.done).length * XP_PER_DONE;
  const noReminder = data.habits.length > 0 && !data.habits.some((h) => h.reminder);

  return (
    <div className="page today">
      <header className="hello">
        <div>
          <h1>Halo{data.name && `, ${data.name}`}!</h1>
          <p>{data.habits.length ? 'Ketuk kotak kalau sudah selesai' : greeting(new Date().getHours())}</p>
        </div>
        <img src="./logo.png" alt="" />
      </header>

      {data.habits.length > 0 && (
        <section className="streak">
          <header>
            <strong>{run ? `${run} hari beruntun` : 'Mulai hari pertama'}</strong>
            <a href="#/reward"><Coins size={16} /> <CountUp value={balance(data)} /></a>
          </header>
          <nav className="week" aria-label="Tujuh hari terakhir">
            {week.map((d) => {
              const s = daySummary(data, d);
              return (
                <button key={d} aria-pressed={d === date} onClick={() => setPicked(d)} className={s.done ? 'lit' : ''}
                  aria-label={`${format(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.done} dari ${s.total} selesai`}>
                  <span>{s.done ? <Flame size={20} /> : format(d, { day: 'numeric' })}</span>
                  <small>{format(d, { weekday: 'short' })}</small>
                </button>
              );
            })}
          </nav>
        </section>
      )}

      {!data.habits.length ? (
        <div className="empty">
          <OpenBook />
          <h2>Bab pertama masih kosong</h2>
          <p>Mulai dari satu kebiasaan kecil. Pilih contoh di bawah atau tulis sendiri.</p>
          <a className="scan-link" href="#/scan"><ScanText size={20} /><span><strong>Scan teks</strong><small>Tempel daftar, jadi kebiasaan otomatis</small></span></a>
          <a className="scan-link" href="#/produk"><Camera size={20} /><span><strong>Scan foto produk</strong><small>Foto skincare, jadi urutan pagi dan malam</small></span></a>
          <TemplateList onPick={onNew} />
          <button className="primary" onClick={() => onNew()}>Tulis kebiasaan sendiri</button>
          <a className="scan-link" href="#/uang"><Wallet size={20} /><span><strong>Catat pengeluaran</strong><small>Pantau belanja bulan ini</small></span></a>
          <a className="scan-link" href="#/pmo"><ShieldCheck size={20} /><span><strong>Stop PMO</strong><small>Hitung hari bersih, privat di perangkat ini</small></span></a>
          <Prayers data={data} date={today} />
          <Water data={data} date={today} />
          <Tasks data={data} date={today} today={today} />
        </div>
      ) : (
        <div className="columns">
          <section aria-label="Kebiasaan hari ini">
            <Prayers data={data} date={date} />
            <div className="day-line">
              <h2>{date === today ? 'Hari ini' : format(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
              <p aria-live="polite">
                {!total ? (done ? `${done} selesai` : 'Longgar')
                  : done === total ? 'Semua selesai!' : `${done} dari ${total} selesai`}
              </p>
            </div>

            {claimable > 0 && <a className="claim-banner" href="#/reward"><Gift size={22} /> <strong>{claimable} misi siap diklaim</strong></a>}

            {due.length > 0 && <ul className="tiles">{due.map((h) => <HabitTile key={h.id} data={data} habit={h} date={date} today={today} />)}</ul>}

            <div className="shortcuts">
              <a href="#/kebiasaan"><ListChecks size={20} /> Kebiasaan</a>
              <a href="#/jadwal"><CalendarClock size={20} /> Jadwal</a>
              <a href="#/fokus"><Timer size={20} /> Timer fokus</a>
              <a href="#/uang"><Wallet size={20} /> Pengeluaran</a>
              <a href="#/ibadah"><MoonStar size={20} /> Ibadah</a>
              <a href="#/pmo"><ShieldCheck size={20} /> Stop PMO</a>
              <a href="#/produk"><Camera size={20} /> Scan produk</a>
              <a href="#/peringkat"><Trophy size={20} /> Peringkat</a>
              <a href="#/bagikan"><Share2 size={20} /> Bagikan</a>
            </div>

            {noReminder && (
              <a className="banner" href="#/jadwal">
                <BellRing size={30} aria-hidden="true" />
                <span><strong>Pasang pengingat</strong><small>Supaya rutinitas tidak terlewat.</small></span>
                <b>Atur</b>
              </a>
            )}

          </section>

          <aside>
            <Tasks data={data} date={date} today={today} />
            <Water data={data} date={date} />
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
