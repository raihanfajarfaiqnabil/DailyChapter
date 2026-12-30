import { useEffect, useState } from 'react';
import { Rocket } from 'lucide-react';
import { useSession } from '../lib/session';
import { watchUpdates, type Update } from '../lib/update';

const LATER = 'dailychapter:later';
const snoozed = (id: string) => {
  const [was, at] = (localStorage.getItem(LATER) ?? '').split('|');
  return was === id && Date.now() - Number(at) < 12 * 3600_000;
};

export function UpdatePrompt() {
  const [update, setUpdate] = useState<Update | null>(null);
  const { user } = useSession();
  // Akun yang pernah masuk di perangkat ini sudah tercadang di cloud.
  const safe = !!user || !!localStorage.getItem('dailychapter:owner');

  useEffect(() => watchUpdates((u) => !snoozed(u.id) && setUpdate(u)), []);
  if (!update) return null;

  const later = () => {
    localStorage.setItem(LATER, `${update.id}|${Date.now()}`);
    setUpdate(null);
  };

  return (
    <aside className="update" role="alertdialog" aria-label="Pembaruan tersedia">
      <Rocket size={30} />
      <div>
        <strong>Versi baru tersedia</strong>
        <small>{safe ? 'Perbarui sekarang untuk fitur terbaru.' : 'Masuk atau daftar dulu agar datamu aman di cloud, lalu perbarui.'}</small>
      </div>
      <div className="update-actions">
        {safe ? <button className="primary" onClick={update.apply}>Update sekarang</button>
          : <a className="primary" href="#/masuk">Masuk / daftar</a>}
        <button className="text-btn" onClick={later}>Nanti saja</button>
      </div>
    </aside>
  );
}
