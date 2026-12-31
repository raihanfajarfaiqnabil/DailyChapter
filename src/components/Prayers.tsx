import { Check } from 'lucide-react';
import { PRAYERS } from '../lib/ibadah';
import { burst } from '../lib/fx';
import { setIbadah } from '../lib/store';
import type { Data } from '../lib/types';

export function Prayers({ data, date }: { data: Data; date: string }) {
  const done = PRAYERS.filter((p) => data.ibadah?.[`${date}|${p.id}`]?.n).length;
  return (
    <section className="card prayers" aria-label="Salat lima waktu">
      <h2><a href="#/ibadah">Salat lima waktu</a> <small>{done} dari 5</small></h2>
      <div>
        {PRAYERS.map((p) => {
          const on = !!data.ibadah?.[`${date}|${p.id}`]?.n;
          return (
            <button key={p.id} aria-pressed={on} onClick={() => {
              setIbadah(date, p.id, on ? 0 : 1);
              if (!on) burst('+5 poin');
            }}>
              <span>{on && <Check size={20} />}</span>{p.name}<small>{p.rakaat} rakaat</small>
            </button>
          );
        })}
      </div>
      <p className="muted rakaat-total">Wajib 17 rakaat sehari semalam.</p>
    </section>
  );
}
