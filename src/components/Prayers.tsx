import { useState } from 'react';
import { Check } from 'lucide-react';
import { weekday } from '../lib/date';
import { prayerSlot, PRAYERS } from '../lib/ibadah';
import { burst } from '../lib/fx';
import { setIbadah } from '../lib/store';
import type { Data } from '../lib/types';

export function Prayers({ data, date }: { data: Data; date: string }) {
  const [choosing, setChoosing] = useState(false);
  const friday = weekday(date) === 5;
  const count = (id: string) => data.ibadah?.[`${date}|${id}`]?.n ?? 0;
  const done = PRAYERS.filter((p) => count(p.id)).length;
  const total = PRAYERS.reduce((sum, p) => sum + prayerSlot(p, friday, count(p.id)).rakaat, 0);
  const mark = (id: string, n: number) => {
    setIbadah(date, id, n);
    setChoosing(false);
    if (n) burst('+5 poin');
  };
  return (
    <section className="card prayers" aria-label="Salat lima waktu">
      <h2><a href="#/ibadah">Salat lima waktu</a> <small>{done} dari 5</small></h2>
      <div>
        {PRAYERS.map((p) => {
          const n = count(p.id);
          const slot = prayerSlot(p, friday, n);
          const pick = friday && p.id === 'dzuhur';
          return (
            <button key={p.id} aria-pressed={!!n} aria-expanded={pick ? choosing : undefined}
              onClick={() => (pick && !n ? setChoosing(!choosing) : mark(p.id, n ? 0 : 1))}>
              <span>{!!n && <Check size={20} />}</span>{slot.name}<small>{slot.rakaat} rakaat</small>
            </button>
          );
        })}
      </div>
      {choosing && friday && !count('dzuhur') && (
        <div className="friday" role="group" aria-label="Pilih salat siang Jumat">
          <button onClick={() => mark('dzuhur', 2)}>Salat Jumat<small>2 rakaat</small></button>
          <button onClick={() => mark('dzuhur', 1)}>Salat Zuhur<small>4 rakaat</small></button>
        </div>
      )}
      <p className="muted rakaat-total">{friday && !count('dzuhur') ? 'Hari Jumat: pilih Salat Jumat atau Zuhur.' : `Wajib ${total} rakaat sehari semalam.`}</p>
    </section>
  );
}
