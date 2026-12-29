import { addDays } from '../lib/date';
import { rate } from '../lib/stats';
import type { Data } from '../lib/types';
import { toneFor } from './icons';

/** Satu kapsul per kebiasaan: persentase jadwal yang selesai dalam 30 hari terakhir. */
export function Capsules({ data, today }: { data: Data; today: string }) {
  const bars = data.habits
    .filter((h) => h.status === 'active')
    .map((h) => ({ h, value: rate({ ...data, habits: [h] }, addDays(today, -29), today) }));
  if (!bars.length) return null;
  return (
    <section className="capsules">
      <h2>30 hari terakhir</h2>
      <ol>
        {bars.map(({ h, value }) => (
          <li key={h.id} className={toneFor(h.icon)} aria-label={`${h.name}: ${value === null ? 'belum ada data' : `${value}%`}`}>
            <span><i style={{ height: `${Math.max(value ?? 0, 18)}%` }}><b>{value === null ? '–' : `${value}%`}</b></i></span>
            <small>{h.name}</small>
          </li>
        ))}
      </ol>
    </section>
  );
}
