import { useEffect, useRef, useState } from 'react';
import { Award, Share2 } from 'lucide-react';
import { badges } from '../lib/badges';
import { burst } from '../lib/fx';
import { titles } from '../lib/rewards';
import { daySummary, levelInfo, totalXp, XP_PER_DONE } from '../lib/stats';
import type { Data } from '../lib/types';
import { toast } from './Toaster';

interface Moment {
  heading: string;
  detail: string;
}

/** Merayakan momen yang baru saja terjadi: poin, hari tuntas, naik level, lencana, gelar. */
export function Celebrate({ data, today }: { data: Data; today: string }) {
  const [moment, setMoment] = useState<Moment | null>(null);
  const previous = useRef<{ today: string; full: boolean; level: number; open: string[]; logs: number; claims: number } | null>(null);

  useEffect(() => {
    const s = daySummary(data, today);
    const unlocked = [
      ...badges(data, today).filter((b) => b.value >= b.goal).map((b) => `Lencana baru: ${b.name}`),
      ...titles(data, today).filter((t) => t.value >= t.goal).map((t) => `Gelar baru: ${t.name}`),
    ];
    const now = {
      today,
      full: s.total > 0 && s.done === s.total,
      level: levelInfo(totalXp(data)).level,
      open: unlocked,
      logs: Object.values(data.logs).filter((l) => l.done).length,
      claims: Object.keys(data.claims ?? {}).length,
    };
    const before = previous.current;
    previous.current = now;
    // Hanya satu kejadian baru; data yang datang sekaligus dari sinkronisasi tidak dirayakan.
    if (!before || before.today !== today) return;
    const ticked = now.logs === before.logs + 1;
    const claimed = now.claims === before.claims + 1;
    if (!ticked && !claimed) return;
    if (ticked) burst(`+${XP_PER_DONE} poin`);

    const fresh = now.open.filter((x) => !before.open.includes(x));
    if (ticked && now.full && !before.full) setMoment({ heading: 'Semua selesai!', detail: 'Bab hari ini lengkap.' });
    else if (now.level > before.level) setMoment({ heading: `Naik ke level ${now.level}`, detail: 'Terus lanjutkan.' });
    else if (fresh.length) setMoment({ heading: fresh[fresh.length - 1], detail: 'Lihat koleksimu di halaman Reward.' });
    if (now.level > before.level) toast(`Naik ke level ${now.level}.`);
  }, [data, today]);

  useEffect(() => {
    if (!moment) return;
    burst(undefined, 40);
    const id = setTimeout(() => setMoment(null), 4500);
    return () => clearTimeout(id);
  }, [moment]);

  return moment ? (
    <div className="moment" role="status">
      <span className="moment-medal"><Award size={34} /></span>
      <span><strong>{moment.heading}</strong><small>{moment.detail}</small></span>
      <a href="#/bagikan" onClick={() => setMoment(null)} aria-label="Bagikan pencapaian"><Share2 size={20} /></a>
      <button onClick={() => setMoment(null)}>Tutup</button>
    </div>
  ) : null;
}
