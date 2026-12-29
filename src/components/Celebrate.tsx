import { useEffect, useRef, useState } from 'react';
import { badges } from '../lib/badges';
import { daySummary, levelInfo, totalXp } from '../lib/stats';
import type { Data } from '../lib/types';
import { toast } from './Toaster';

/** Merayakan momen yang baru saja terjadi: hari tuntas, naik level, lencana baru. */
export function Celebrate({ data, today }: { data: Data; today: string }) {
  const [burst, setBurst] = useState(0);
  const previous = useRef<{ today: string; full: boolean; level: number; open: string[]; logs: number } | null>(null);

  useEffect(() => {
    const s = daySummary(data, today);
    const now = {
      today,
      full: s.total > 0 && s.done === s.total,
      level: levelInfo(totalXp(data)).level,
      open: badges(data, today).filter((b) => b.value >= b.goal).map((b) => b.id),
      logs: Object.values(data.logs).filter((l) => l.done).length,
    };
    const before = previous.current;
    previous.current = now;
    // Hanya satu centang baru; data yang datang sekaligus dari sinkronisasi tidak dirayakan.
    if (!before || before.today !== today || now.logs !== before.logs + 1) return;
    if (now.full && !before.full) {
      setBurst((n) => n + 1);
      toast('Semua selesai. Bab hari ini lengkap!');
    }
    if (now.level > before.level) toast(`Naik ke level ${now.level}.`);
    for (const b of badges(data, today)) if (now.open.includes(b.id) && !before.open.includes(b.id)) toast(`Lencana baru: ${b.name}`);
  }, [data, today]);

  return burst ? (
    <div className="confetti" key={burst} aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i key={i} style={{ '--x': `${(i * 137) % 100}%`, '--d': `${(i % 9) * 60}ms`, '--r': `${(i * 83) % 360}deg` } as React.CSSProperties} />
      ))}
    </div>
  ) : null;
}
