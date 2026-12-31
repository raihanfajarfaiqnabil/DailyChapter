import { GlassWater, Minus, Plus } from 'lucide-react';
import { WATER_GOAL } from '../lib/daily';
import { setWater } from '../lib/store';
import type { Data } from '../lib/types';

export function Water({ data, date }: { data: Data; date: string }) {
  const n = data.water?.[date]?.n ?? 0;
  return (
    <section className="card water" aria-label="Air minum">
      <h2>Air minum</h2>
      <p className="muted" aria-live="polite">{n >= WATER_GOAL ? `${n} gelas, sasaran tercapai!` : `${n} dari ${WATER_GOAL} gelas`}</p>
      <div className="glasses" aria-hidden="true">
        {Array.from({ length: WATER_GOAL }, (_, i) => <GlassWater key={i} size={24} className={i < n ? 'full' : ''} />)}
      </div>
      <div className="water-buttons">
        <button className="round" aria-label="Kurangi satu gelas" disabled={!n} onClick={() => setWater(date, n - 1)}><Minus size={20} /></button>
        <button className="primary" onClick={() => setWater(date, n + 1)}><Plus size={20} /> 1 gelas</button>
      </div>
    </section>
  );
}
