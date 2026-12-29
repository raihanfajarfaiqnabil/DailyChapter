import { ArrowRight } from 'lucide-react';
import { TEMPLATES } from '../lib/templates';
import { timesOf } from '../lib/times';
import type { Habit } from '../lib/types';
import { iconFor } from './icons';

export function TemplateList({ onPick }: { onPick: (preset: Partial<Habit>) => void }) {
  return (
    <ul className="templates">
      {TEMPLATES.map((t) => {
        const Icon = iconFor(t.icon!);
        const info = [t.steps && `${t.steps.length} langkah`, t.reminder && `jam ${timesOf(t as Habit).join(', ')}`].filter(Boolean).join(', ');
        return (
          <li key={t.name}>
            <button className={t.kind ?? 'build'} onClick={() => onPick(t)}>
              <span className="habit-icon"><Icon size={20} /></span>
              <span className="habit-text">{t.name}{info && <small>{info}</small>}</span>
              <ArrowRight className="go" size={18} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
