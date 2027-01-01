import { useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import { Menu } from './Menu';

/** Tombol + membuka semua fitur, agar tidak perlu menggulir untuk menemukannya. */
export function AddSheet({ onNew, onClose }: { onNew: () => void; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', key);
    addEventListener('hashchange', onClose);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('hashchange', onClose);
    };
  }, [onClose]);
  return (
    <div className="hub" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="Semua fitur" onClick={(e) => { e.stopPropagation(); if ((e.target as Element).closest('a')) onClose(); }}>
        <header><h2>Mau ngapain?</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={22} /></button></header>
        <button className="primary" onClick={() => { onClose(); onNew(); }}><Plus size={20} /> Kebiasaan baru</button>
        <Menu />
      </section>
    </div>
  );
}
