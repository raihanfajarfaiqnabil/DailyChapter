import { Award, Lock } from 'lucide-react';
import { badges } from '../lib/badges';
import type { Data } from '../lib/types';

export function Badges({ data, today }: { data: Data; today: string }) {
  const list = badges(data, today);
  return (
    <section className="panel">
      <h2>Pencapaian, {list.filter((b) => b.value >= b.goal).length} dari {list.length}</h2>
      <ul className="badges">
        {list.map((b) => {
          const open = b.value >= b.goal;
          return (
            <li key={b.id} className={open ? 'open' : ''}>
              <span className="seal">{open ? <Award size={24} /> : <Lock size={18} />}</span>
              <strong>{b.name}</strong>
              <small>{b.hint}</small>
              {!open && <small>{b.value} dari {b.goal}</small>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
