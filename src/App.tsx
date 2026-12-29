import { useEffect, useState } from 'react';
import { BookOpen, ChartColumn, ListChecks, UserRound } from 'lucide-react';
import { HabitForm, newHabit } from './components/HabitForm';
import { toKey } from './lib/date';
import { useData, useSaveFailed, useTheme } from './lib/store';
import type { Habit } from './lib/types';
import { Habits } from './pages/Habits';
import { Profile } from './pages/Profile';
import { Progress } from './pages/Progress';
import { Today } from './pages/Today';
import { resumeSession } from './lib/session';
import { useReminders } from './lib/reminders';

const PAGES = [
  ['beranda', 'Beranda', BookOpen],
  ['kebiasaan', 'Kebiasaan', ListChecks],
  ['progres', 'Progres', ChartColumn],
  ['profil', 'Profil', UserRound],
] as const;

const useHash = () => {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash.slice(2);
};

/** Tanggal lokal hari ini, diperbarui saat lewat tengah malam atau aplikasi dibuka lagi. */
const useToday = () => {
  const [today, setToday] = useState(() => toKey(new Date()));
  useEffect(() => {
    const tick = () => setToday(toKey(new Date()));
    const id = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
};

export function App() {
  const data = useData();
  const today = useToday();
  const page = useHash() || 'beranda';
  const saveFailed = useSaveFailed();
  const [editing, setEditing] = useState<{ habit: Habit; isNew: boolean } | null>(null);
  useTheme(data.theme);
  useReminders();
  useEffect(resumeSession, []);

  const onNew = (preset?: Partial<Habit>) => setEditing({ habit: newHabit(preset), isNew: true });

  return (
    <div className="shell">
      <nav className="nav" aria-label="Utama">
        <span className="brand"><img src="./icon.svg" alt="" />DailyChapter<small>Make Every Day Count.</small></span>
        {PAGES.map(([key, label, Icon]) => (
          <a key={key} href={`#/${key}`} aria-current={page === key ? 'page' : undefined}>
            <Icon size={21} /><span>{label}</span>
          </a>
        ))}
      </nav>
      <main>
        {saveFailed && <p className="error" role="alert">Perubahan tidak tersimpan: penyimpanan perangkat penuh atau diblokir.</p>}
        {page === 'kebiasaan' ? <Habits data={data} today={today} onNew={() => onNew()} onEdit={(habit) => setEditing({ habit, isNew: false })} />
          : page === 'progres' ? <Progress data={data} today={today} />
          : page === 'profil' ? <Profile data={data} />
          : <Today data={data} today={today} onNew={onNew} />}
      </main>
      {editing && <HabitForm initial={editing.habit} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </div>
  );
}
