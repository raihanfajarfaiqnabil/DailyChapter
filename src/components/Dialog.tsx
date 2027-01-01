import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Mascot } from './Mascot';

interface Options { ok?: string; cancel?: string; danger?: boolean; input?: string }
interface Request extends Options { message: string; done: (value: string | null) => void }

let queue: Request[] = [];
const listeners = new Set<() => void>();
const set = (next: Request[]) => {
  queue = next;
  listeners.forEach((l) => l());
};
const open = (message: string, options: Options) => new Promise<string | null>((done) => set([...queue, { ...options, message, done }]));

/** Pengganti confirm() bawaan: popup aplikasi. */
export const ask = async (message: string, options: Options = {}) => (await open(message, options)) !== null;
/** Pengganti prompt(): null bila dibatalkan. */
export const askText = (message: string, value: string, options: Options = {}) => open(message, { ok: 'Simpan', ...options, input: value });

export function Dialog() {
  const current = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => queue[0]);
  const box = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (current && !box.current?.open) box.current?.showModal();
  }, [current]);
  if (!current) return null;

  const close = (value: string | null) => {
    box.current?.close();
    set(queue.slice(1));
    current.done(value);
  };
  return (
    <dialog key={queue.length + current.message} ref={box} className="popup" aria-labelledby="popup-text"
      onCancel={(e) => { e.preventDefault(); close(null); }} onClick={(e) => e.target === box.current && close(null)}>
      <form onSubmit={(e) => { e.preventDefault(); close(input.current?.value ?? ''); }}>
        <Mascot size={88} />
        <p id="popup-text">{current.message}</p>
        {current.input !== undefined && <input ref={input} defaultValue={current.input} maxLength={60} aria-label={current.message} autoFocus />}
        <button className={current.danger ? 'primary danger' : 'primary'}>{current.ok ?? 'Ya, lanjut'}</button>
        <button type="button" className="secondary" onClick={() => close(null)}>{current.cancel ?? 'Batal'}</button>
      </form>
    </dialog>
  );
}
