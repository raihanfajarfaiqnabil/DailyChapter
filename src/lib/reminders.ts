import { LocalNotifications } from '@capacitor/local-notifications';
import { useEffect } from 'react';
import { toKey } from './date';
import { alarms, applyDone, FullScreen, fullScreenOn } from './fullscreen';
import { isNative } from './native';
import { plan } from './schedule';
import { schoolAlerts } from './school';
import { syncStudy } from './study';
import { getLog, isDue } from './stats';
import { completeLog } from './steps';
import { getData, setLog, subscribe } from './store';
import { timesOf } from './times';
import type { Data, Habit } from './types';

const SENT = 'dailychapter:notified';
/** Pengingat yang terlewat lebih lama dari ini tidak dikirim susulan. */
const WINDOW_MINUTES = 10;
const SNOOZE_MINUTES = 10;
const SCHOOL_ID = 50_000;
const SNOOZE_ID = 100_000; // di atas rentang id jadwal biasa, agar tidak ikut dibatalkan
const CHANNEL = 'alarm';
const BODY = 'Waktunya mengisi bab hari ini.';

export const dueReminders = (data: Data, now: Date): { habit: Habit; time: string }[] => {
  const today = toKey(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  return data.habits.flatMap((h) => {
    const log = getLog(data, h.id, today);
    if (h.status !== 'active' || log?.done || log?.slip || !isDue(data, h, today)) return [];
    // Hanya jam terbaru, supaya beberapa jam berdekatan tidak berbunyi bertumpuk.
    const time = timesOf(h).filter((t) => {
      const late = minutes - (Number(t.slice(0, 2)) * 60 + Number(t.slice(3)));
      return late >= 0 && late < WINDOW_MINUTES;
    }).at(-1);
    return time ? [{ habit: h, time }] : [];
  });
};

export const askPermission = async () => {
  if (!isNative) return 'Notification' in window && (await Notification.requestPermission()) === 'granted';
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
  // Tanpa izin "Alarm & pengingat", Android boleh menunda bunyinya.
  if ((await LocalNotifications.checkExactNotificationSetting()).exact_alarm !== 'granted')
    await LocalNotifications.changeExactNotificationSetting();
  return true;
};

/** Di Android pengingat dijadwalkan ke sistem, jadi tetap berbunyi saat aplikasi ditutup. */
const reschedule = async () => {
  if ((await LocalNotifications.checkPermissions()).display !== 'granted') return;
  const exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  const { notifications: old } = await LocalNotifications.getPending();
  const stale = old.filter((n) => n.id < SNOOZE_ID);
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map(({ id }) => ({ id })) });
  const data = getData();
  // Layar penuh menggantikan notifikasi biasa agar tidak berbunyi dua kali.
  if (fullScreenOn()) return FullScreen.sync({ alarms: alarms(data, new Date()) });
  await FullScreen.sync({ alarms: [] });
  const next = plan(data, new Date());
  const school = schoolAlerts(data, new Date(Date.now() + 1000), 14).slice(0, 100);
  if (school.length)
    await LocalNotifications.schedule({
      notifications: school.map((n, i) => ({
        id: SCHOOL_ID + i, title: n.title, body: n.body, channelId: CHANNEL,
        schedule: { at: n.at, allowWhileIdle: true }, isExactNotification: exact,
      })),
    });
  if (next.length)
    await LocalNotifications.schedule({
      notifications: next.map((n) => ({
        id: n.id,
        title: n.title,
        body: BODY,
        channelId: CHANNEL,
        actionTypeId: data.habits.find((h) => h.id === n.habitId)?.kind === 'reduce' ? 'reduce' : 'build',
        extra: { habitId: n.habitId },
        schedule: { at: n.at, allowWhileIdle: true },
        isExactNotification: exact, // false: jangan membuka pengaturan setiap kali menjadwal ulang
      })),
    });
};

let queue: Promise<unknown> = Promise.resolve();
export const rescheduleSoon = () => void (queue = queue.then(reschedule).catch(() => {}));

const setupNative = async () => {
  await LocalNotifications.createChannel({ id: CHANNEL, name: 'Alarm kebiasaan', importance: 5, sound: 'alarm.wav', vibration: true, visibility: 1 });
  const snooze = { id: 'snooze', title: `Tunda ${SNOOZE_MINUTES} menit` };
  await LocalNotifications.registerActionTypes({
    types: [
      { id: 'build', actions: [{ id: 'done', title: 'Selesai' }, snooze] },
      { id: 'reduce', actions: [{ id: 'done', title: 'Berhasil menahan' }, snooze] },
    ],
  });
  return LocalNotifications.addListener('localNotificationActionPerformed', ({ actionId, notification }) => {
    const h = getData().habits.find((x) => x.id === notification.extra?.habitId);
    if (!h) return;
    if (actionId === 'done') setLog(h.id, toKey(new Date()), completeLog(h));
    if (actionId === 'snooze')
      void LocalNotifications.schedule({
        notifications: [{
          id: SNOOZE_ID + (notification.id % SNOOZE_ID), title: h.name, body: BODY, channelId: CHANNEL,
          actionTypeId: h.kind === 'reduce' ? 'reduce' : 'build', extra: { habitId: h.id },
          schedule: { at: new Date(Date.now() + SNOOZE_MINUTES * 60_000), allowWhileIdle: true },
          isExactNotification: false,
        }],
      });
  });
};

const check = async () => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const today = toKey(now);
  for (const n of schoolAlerts(getData(), new Date(now.getTime() - WINDOW_MINUTES * 60_000), 1).filter((x) => x.at <= now)) {
    const sent: string[] = JSON.parse(localStorage.getItem(SENT) ?? '[]');
    const id = `${today}|${n.key}`;
    if (sent.includes(id)) continue;
    localStorage.setItem(SENT, JSON.stringify([...sent.filter((x) => x.startsWith(today)), id]));
    const registration = await navigator.serviceWorker?.getRegistration();
    const options = { body: n.body, icon: './icon-192.png', tag: `dc-${n.key}` };
    if (registration) await registration.showNotification(n.title, options);
    else new Notification(n.title, options);
  }
  for (const { habit, time } of dueReminders(getData(), now)) {
    const id = `${today}|${habit.id}|${time}`;
    const sent: string[] = JSON.parse(localStorage.getItem(SENT) ?? '[]');
    if (sent.includes(id)) continue;
    localStorage.setItem(SENT, JSON.stringify([...sent.filter((x) => x.startsWith(today)), id]));
    const options = { body: `${time}. ${BODY}`, icon: './icon-192.png', tag: `dc-${habit.id}`, renotify: true, requireInteraction: true, vibrate: [300, 150, 300] };
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(habit.name, options);
    else new Notification(habit.name, options);
  }
};

export const useReminders = () =>
  useEffect(() => {
    if (isNative) {
      const listener = setupNative().catch(() => undefined);
      void listener.then(rescheduleSoon);
      const off = subscribe(rescheduleSoon);
      syncStudy(getData());
      const offStudy = subscribe(() => syncStudy(getData()));
      document.addEventListener('visibilitychange', rescheduleSoon);
      const done = () => void (document.visibilityState === 'visible' && applyDone().catch(() => {}));
      document.addEventListener('visibilitychange', done);
      done();
      return () => {
        off();
        offStudy();
        document.removeEventListener('visibilitychange', done);
        document.removeEventListener('visibilitychange', rescheduleSoon);
        void listener.then((l) => l?.remove());
      };
    }
    const run = () => void check().catch(() => {});
    run();
    const id = setInterval(run, 5_000);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

export const testReminder = async () => {
  if (isNative) {
    await LocalNotifications.schedule({
      notifications: [{ id: SNOOZE_ID - 1 + SNOOZE_ID, title: 'Uji alarm', body: BODY, channelId: CHANNEL, schedule: { at: new Date(Date.now() + 10_000), allowWhileIdle: true } }],
    });
    return;
  }
  const options = { body: 'Pengingat berfungsi.', icon: './icon-192.png', tag: 'dc-uji' };
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration) await registration.showNotification('Uji pengingat', options);
  else new Notification('Uji pengingat', options);
};
