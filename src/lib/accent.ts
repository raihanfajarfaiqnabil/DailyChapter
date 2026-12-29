import { useSyncExternalStore } from 'react';

export const ACCENTS = [['jingga', 'Jingga', '#c4500a'], ['hijau', 'Hijau', '#22594a'], ['biru', 'Biru', '#274b7a'], ['marun', 'Marun', '#7a2f3c'], ['ungu', 'Ungu', '#55407a']] as const;

const KEY = 'dailychapter:accent';
const listeners = new Set<() => void>();
const read = () => localStorage.getItem(KEY) ?? 'jingga';

export const setAccent = (value: string) => {
  localStorage.setItem(KEY, value);
  applyAccent();
  listeners.forEach((l) => l());
};

export const applyAccent = () => {
  document.documentElement.dataset.accent = read();
};

export const useAccent = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), read);
