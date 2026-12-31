import { registerPlugin } from '@capacitor/core';
import { toKey } from './date';
import { plan } from './schedule';
import { schoolAlerts } from './school';
import { completeLog } from './steps';
import { getData, setLog } from './store';
import type { Data } from './types';

export const FullScreen = registerPlugin<{
  status(): Promise<{ overlay: boolean; fullScreen: boolean }>;
  sync(options: { alarms: Alarm[] }): Promise<void>;
  test(): Promise<void>;
  takeDone(): Promise<{ done: string }>;
  openOverlay(): Promise<void>;
  openFullScreen(): Promise<void>;
}>('FullScreen');

export interface Alarm { at: number; title: string; body: string; habitId: string }

const KEY = 'dailychapter:layar';
export const fullScreenOn = () => localStorage.getItem(KEY) !== '0';
export const setFullScreenOn = (on: boolean) => localStorage.setItem(KEY, on ? '1' : '0');

/** Pengingat kebiasaan dan sekolah terdekat, urut waktu. */
export const alarms = (data: Data, now: Date): Alarm[] =>
  [
    ...plan(data, now, 14).map((n) => ({ at: n.at.getTime(), title: n.title, body: 'Waktunya mengisi bab hari ini.', habitId: n.habitId })),
    ...schoolAlerts(data, new Date(now.getTime() + 1000), 14).map((n) => ({ at: n.at.getTime(), title: n.title, body: n.body, habitId: '' })),
  ].sort((a, b) => a.at - b.at).slice(0, 80);

/** Catat kebiasaan yang ditandai selesai dari layar pengingat. */
export const applyDone = async () => {
  const list: { habitId: string; date: string }[] = JSON.parse((await FullScreen.takeDone()).done);
  for (const { habitId, date } of list) {
    const habit = getData().habits.find((h) => h.id === habitId);
    if (habit && date <= toKey(new Date())) setLog(habitId, date, completeLog(habit));
  }
};
