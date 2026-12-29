import { useEffect } from 'react';
import { toKey } from './date';
import { getLog, isDue } from './stats';
import { getData } from './store';
import type { Data, Habit } from './types';

const SENT = 'dailychapter:notified';
/** Pengingat yang terlewat lebih lama dari ini tidak dikirim susulan. */
const WINDOW_MINUTES = 30;

export const dueReminders = (data: Data, now: Date): Habit[] => {
  const today = toKey(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  return data.habits.filter((h) => {
    if (!h.reminder || h.status !== 'active') return false;
    const [hour, minute] = h.reminder.split(':').map(Number);
    const late = minutes - (hour * 60 + minute);
    const log = getLog(data, h.id, today);
    return late >= 0 && late < WINDOW_MINUTES && !log?.done && !log?.slip && isDue(data, h, today);
  });
};

export const askPermission = async () =>
  'Notification' in window && (await Notification.requestPermission()) === 'granted';

const check = async () => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const today = toKey(now);
  for (const h of dueReminders(getData(), now)) {
    const id = `${today}|${h.id}|${h.reminder}`;
    const sent: string[] = JSON.parse(localStorage.getItem(SENT) ?? '[]');
    if (sent.includes(id)) continue;
    localStorage.setItem(SENT, JSON.stringify([...sent.filter((x) => x.startsWith(today)), id]));
    const options = { body: 'Waktunya mengisi bab hari ini.', icon: './icon-192.png', tag: `dc-${h.id}` };
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(h.name, options);
    else new Notification(h.name, options);
  }
};

export const useReminders = () =>
  useEffect(() => {
    const run = () => void check().catch(() => {});
    run();
    const id = setInterval(run, 20_000);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);
