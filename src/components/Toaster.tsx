import { useSyncExternalStore } from 'react';

let items: { id: number; text: string }[] = [];
let next = 0;
const listeners = new Set<() => void>();
const set = (v: typeof items) => {
  items = v;
  listeners.forEach((l) => l());
};

export const toast = (text: string) => {
  const id = ++next;
  // Pesan yang sama tidak ditumpuk.
  set([...items.filter((t) => t.text !== text), { id, text }].slice(-2));
  setTimeout(() => set(items.filter((t) => t.id !== id)), 3800);
};

export function Toaster() {
  const list = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => items);
  return (
    <div className="toasts" role="status">
      {list.map((t) => <p key={t.id}>{t.text}</p>)}
    </div>
  );
}
