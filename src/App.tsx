import { useCallback, useEffect, useState } from 'react';
import { AddSheet } from './components/AddSheet';
import { Dialog } from './components/Dialog';
import { CalendarClock, Camera, ChartColumn, Gift, House, ListChecks, Plus, Sparkles, UserRound, Users } from 'lucide-react';
import { UpdatePrompt } from './components/UpdatePrompt';
import { startCalendarSync } from './lib/calendar';
import { Rewards } from './pages/Rewards';
import { Leaderboard } from './pages/Leaderboard';
import { ShareCard } from './pages/ShareCard';
import { Celebrate } from './components/Celebrate';
import { Toaster } from './components/Toaster';
import { AlarmScreen } from './components/AlarmScreen';
import { Auth } from './pages/Auth';
import { Agenda } from './pages/Agenda';
import { Help } from './pages/Help';
import { Focus } from './pages/Focus';
import { useFocusWatcher } from './lib/focus';
import { Scan } from './pages/Scan';
import { Products } from './pages/Products';
import { Money } from './pages/Money';
import { Ibadah } from './pages/Ibadah';
import { Pmo } from './pages/Pmo';
import { Smoke } from './pages/Smoke';
import { Block } from './pages/Block';
import { Ai } from './pages/Ai';
import { Sosmed } from './pages/Sosmed';
import { Pesan } from './pages/Pesan';
import { lazy, Suspense } from 'react';
import { Ajak } from './pages/Ajak';
import { CATEGORIES } from './lib/feed';
import { Privasi } from './pages/Privasi';
import { Sekolah } from './pages/Sekolah';
import { Judol } from './pages/Judol';
import { Tidur } from './pages/Tidur';
import { HabitForm, newHabit } from './components/HabitForm';
import { toKey } from './lib/date';
import { useData, useSaveFailed, useTheme } from './lib/store';
import type { Habit } from './lib/types';
import { Habits } from './pages/Habits';
import { Profile } from './pages/Profile';
import { Progress } from './pages/Progress';
import { Today } from './pages/Today';
import { redeemPending, syncInvite } from './lib/invite';
import { startLinks } from './lib/links';
import { toast } from './components/Toaster';
import { useSession, resumeSession, SIGNED_OUT } from './lib/session';
import { startDriveBackup } from './lib/drive';
import { useReminders } from './lib/reminders';

// `side`: hanya tampil di menu samping desktop; di ponsel dibuka dari Beranda.
const PAGES = [
  ['beranda', 'Beranda', House, ''],
  ['kebiasaan', 'Kebiasaan', ListChecks, 'side'],
  ['jadwal', 'Jadwal', CalendarClock, 'side'],
  ['sosmed', 'Sosmed', Users, ''],
  ['ai', 'AI', Sparkles, ''],
  ['progres', 'Progres', ChartColumn, ''],
  ['reward', 'Reward', Gift, ''],
  ['produk', 'Scan', Camera, 'side'],
  ['profil', 'Profil', UserRound, ''],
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

const Yasin = lazy(() => import('./pages/Yasin').then((m) => ({ default: m.Yasin })));

export function App() {
  const data = useData();
  const today = useToday();
  const hash = useHash();
  // Kunjungan pertama tanpa data: sambut dengan halaman masuk.
  const firstVisit = !data.habits.length && !localStorage.getItem('dailychapter:owner') && !localStorage.getItem('dailychapter:guest');
  const signedOut = !!localStorage.getItem(SIGNED_OUT);
  const page = signedOut && hash !== 'privasi' && !hash.startsWith('post/') ? 'masuk' : hash || (firstVisit ? 'masuk' : 'beranda');
  const saveFailed = useSaveFailed();
  const [editing, setEditing] = useState<{ habit: Habit; isNew: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const closeSheet = useCallback(() => setAdding(false), []);
  useTheme(data.theme);
  useFocusWatcher();
  useReminders();
  useEffect(resumeSession, []);
  useEffect(startLinks, []);
  const uid = useSession().user?.uid;
  useEffect(() => {
    if (!uid) return;
    // Beri waktu data dari cloud masuk dulu sebelum mencatat poin.
    const timer = setTimeout(() => void redeemPending().then((message) => {
      if (message) toast(message);
      return syncInvite();
    }).catch(() => {}), 5000);
    return () => clearTimeout(timer);
  }, [uid]);
  useEffect(startCalendarSync, []);
  useEffect(startDriveBackup, []);

  const onNew = (preset?: Partial<Habit>) => setEditing({ habit: newHabit(structuredClone(preset)), isNew: true });

  if (page === 'masuk') return (
    <>
      <Auth />
      <Toaster />
      <Dialog />
    </>
  );

  return (
    <div className="shell">
      <nav className="nav" aria-label="Utama">
        <span className="brand"><img src="./logo.png" alt="" />DailyChapter<small>Make Every Day Count.</small></span>
        {PAGES.map(([key, label, Icon, cls]) => (
          <a key={key} className={`to-${key} ${cls}`} href={`#/${key}`} aria-current={page === key || (key === 'sosmed' && page.startsWith('komunitas/')) ? 'page' : undefined}>
            <Icon size={23} /><span>{label}</span>
          </a>
        ))}
        <button className="nav-add" onClick={() => setAdding(true)} aria-label="Tambah dan semua fitur" aria-haspopup="dialog"><Plus size={28} /><span>Tambah baru</span></button>
      </nav>
      <main>
        {saveFailed && <p className="error" role="alert">Perubahan tidak tersimpan: penyimpanan perangkat penuh atau diblokir.</p>}
        <div className="view" key={page}>
          {page === 'kebiasaan' ? <Habits data={data} today={today} onNew={onNew} onEdit={(habit) => setEditing({ habit, isNew: false })} />
            : page === 'jadwal' ? <Agenda data={data} today={today} onNew={() => onNew({ reminder: '07:00' })} onEdit={(habit) => setEditing({ habit, isNew: false })} />
            : page === 'progres' ? <Progress data={data} today={today} />
            : page === 'scan' ? <Scan />
            : page === 'produk' ? <Products />
            : page === 'ibadah' ? <Ibadah data={data} today={today} />
            : page === 'tidur' ? <Tidur today={today} />
            : page === 'judol' ? <Judol today={today} />
            : page === 'sekolah' ? <Sekolah data={data} />
            : page === 'privasi' ? <Privasi />
            : page === 'ai' ? <Ai data={data} />
            : page === 'yasin' ? <Suspense fallback={<div className="card skeleton" aria-label="Memuat" />}><Yasin data={data} today={today} /></Suspense>
            : page === 'ajak' ? <Ajak />
            : page.startsWith('komunitas/') ? <Sosmed topic={CATEGORIES.find((c) => c === page.slice(10)) ?? 'Lainnya'} />
            : page.startsWith('post/') ? <Sosmed post={page.slice(5)} />
            : page === 'pesan' ? <Pesan />
            : page.startsWith('pesan/') ? <Pesan peer={page.slice(6)} />
            : page === 'sosmed' ? <Sosmed />
            : page.startsWith('orang/') ? <Sosmed author={page.slice(6)} />
            : page === 'blokir' ? <Block />
            : page === 'rokok' ? <Smoke today={today} />
            : page === 'pmo' ? <Pmo today={today} />
            : page === 'uang' ? <Money data={data} today={today} />
            : page === 'reward' ? <Rewards data={data} today={today} />
            : page === 'peringkat' ? <Leaderboard />
            : page === 'bagikan' ? <ShareCard data={data} today={today} />
            : page === 'bantuan' ? <Help />
            : page === 'fokus' ? <Focus data={data} />
            : page === 'profil' ? <Profile data={data} />
            : <Today data={data} today={today} onNew={onNew} />}
        </div>
      </main>
      {adding && <AddSheet onNew={() => onNew()} onClose={closeSheet} />}
      <Celebrate data={data} today={today} />
      <Toaster />
      <Dialog />
      <UpdatePrompt />
      <AlarmScreen />
      {editing && <HabitForm initial={editing.habit} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </div>
  );
}
