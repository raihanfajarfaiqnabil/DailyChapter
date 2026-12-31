import { useEffect, useState } from 'react';
import { toKey } from '../lib/date';
import { isNative } from '../lib/native';
import { fullScreenOn } from '../lib/fullscreen';
import { dueReminders } from '../lib/reminders';
import { schoolAlerts } from '../lib/school';
import { completeLog } from '../lib/steps';
import { getData, setLog } from '../lib/store';

interface Show { key: string; title: string; body: string; habitId?: string }
const SEEN = 'dailychapter:layar-tampil';
export const TEST_EVENT = 'dailychapter:coba-layar';

const due = (): Show[] => {
  const now = new Date();
  return [
    ...dueReminders(getData(), now).map(({ habit, time }) => ({ key: `${habit.id}|${time}`, title: habit.name, body: 'Waktunya mengisi bab hari ini.', habitId: habit.id })),
    ...schoolAlerts(getData(), new Date(now.getTime() - 10 * 60_000), 1).filter((n) => n.at <= now).map((n) => ({ key: n.key, title: n.title, body: n.body })),
  ];
};

/** Pengingat layar penuh di web, selama aplikasi terbuka. Di Android ditangani sistem. */
export function AlarmScreen() {
  const [show, setShow] = useState<Show | null>(null);
  useEffect(() => {
    const test = () => setShow({ key: 'coba', title: 'Skincare pagi', body: 'Ini contoh pengingat layar penuh.' });
    addEventListener(TEST_EVENT, test);
    const tick = () => {
      if (isNative || !fullScreenOn() || document.visibilityState !== 'visible') return;
      const today = toKey(new Date());
      const seen: string[] = JSON.parse(localStorage.getItem(SEEN) ?? '[]');
      const next = due().find((x) => !seen.includes(`${today}|${x.key}`));
      if (!next) return;
      localStorage.setItem(SEEN, JSON.stringify([...seen.filter((x) => x.startsWith(today)), `${today}|${next.key}`]));
      navigator.vibrate?.([300, 150, 300]);
      setShow(next);
    };
    tick();
    const id = setInterval(tick, 15_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      removeEventListener(TEST_EVENT, test);
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  if (!show) return null;
  const done = () => {
    const habit = getData().habits.find((h) => h.id === show.habitId);
    if (habit) setLog(habit.id, toKey(new Date()), completeLog(habit));
    setShow(null);
  };
  return (
    <div className="alarm" role="alertdialog" aria-label={`Waktunya ${show.title}`}>
      <img src="./logo.png" alt="" />
      <time>{new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</time>
      <p>Waktunya</p>
      <h2>{show.title}</h2>
      <p>{show.body}</p>
      {show.habitId && <button className="primary" onClick={done}>Sudah dikerjakan</button>}
      <button className="secondary" onClick={() => { const later = show; setShow(null); setTimeout(() => setShow(later), 600_000); }}>Ingatkan 10 menit lagi</button>
      <button className="link" onClick={() => setShow(null)}>Tutup</button>
    </div>
  );
}
