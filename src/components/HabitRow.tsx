import { useState } from 'react';
import { Check, ChevronDown, Flame, Minus, Plus, RotateCcw } from 'lucide-react';
import { addDays } from '../lib/date';
import { completeLog, stepLog } from '../lib/steps';
import { setLog } from '../lib/store';
import { getLog, streak, weekCount } from '../lib/stats';
import type { Data, Habit } from '../lib/types';
import { iconFor } from './icons';

export function HabitRow({ data, habit: h, date, today }: { data: Data; habit: Habit; date: string; today: string }) {
  const log = getLog(data, h.id, date);
  const Icon = iconFor(h.icon);
  const s = streak(data, h, today);
  const count = log?.count ?? 0;
  const [open, setOpen] = useState(false);
  const steps = h.steps ?? [];
  const checked = log?.steps ?? [];
  const toggle = (id: string) => setLog(h.id, date, stepLog(h, checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id]));
  const write = (n: number) => setLog(h.id, date, n <= 0 ? null : { count: n, done: n >= h.target });

  const meta = [
    steps.length ? `${checked.length} dari ${steps.length} langkah` : null,
    h.target > 1 ? `${count} dari ${h.target} ${h.unit}`.trim() : null,
    h.schedule.type === 'weekly' ? `${weekCount(data, h, date)} dari ${h.schedule.times} minggu ini` : null,
    log?.slip ? 'Terpeleset. Besok halaman baru.' : null,
  ].filter(Boolean);

  return (
    <li className={`habit ${steps.length ? 'routine' : ''} ${h.kind} ${log?.done ? 'done' : ''} ${log?.slip ? 'slip' : ''}`}>
      <span className="habit-icon"><Icon size={21} /></span>
      <span className="habit-text">
        <strong>{h.name}</strong>
        {meta.map((m) => <small key={m}>{m}</small>)}
        <span className="trail">
          <span className="dots" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => {
              const l = getLog(data, h.id, addDays(date, i - 6));
              return <i key={i} className={l?.done ? 'hit' : l?.slip ? 'miss' : ''} />;
            })}
          </span>
          {s.current > 1 && <small className="flame"><Flame size={13} />{s.current} {s.unit} beruntun</small>}
        </span>
        {h.target > 1 && <span className="meter"><i style={{ width: `${Math.min(100, (count / h.target) * 100)}%` }} /></span>}
      </span>
      <span className="habit-actions">
        {h.kind === 'reduce' ? (
          log ? (
            <button className="icon-btn" onClick={() => setLog(h.id, date, null)} aria-label={`Batalkan catatan ${h.name}`}>
              {log.done ? <span className="check on"><Check size={18} /></span> : <RotateCcw size={18} />}
            </button>
          ) : (
            <>
              <button className="text-btn" onClick={() => setLog(h.id, date, { count: 0, done: false, slip: true })}>Terpeleset</button>
              <button className="check" onClick={() => setLog(h.id, date, { count: 1, done: true })} aria-label={`Berhasil menahan: ${h.name}`}><Check size={18} /></button>
            </>
          )
        ) : steps.length ? (
          <>
            <button className="icon-btn chevron" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Lihat langkah ${h.name}`}><ChevronDown size={20} /></button>
            <button className={`check ${log?.done ? 'on' : ''}`} onClick={() => setLog(h.id, date, log?.done ? null : completeLog(h))} aria-pressed={!!log?.done} aria-label={`Selesai: ${h.name}`}>
              <Check size={18} />
            </button>
          </>
        ) : h.target > 1 ? (
          <>
            {count > 0 && <button className="icon-btn" onClick={() => write(count - 1)} aria-label={`Kurangi ${h.name}`}><Minus size={16} /></button>}
            <button className={`check ${log?.done ? 'on' : ''}`} onClick={() => !log?.done && write(count + 1)} aria-label={`Tambah ${h.name}`}>
              {log?.done ? <Check size={18} /> : <Plus size={18} />}
            </button>
          </>
        ) : (
          <button className={`check ${log?.done ? 'on' : ''}`} onClick={() => write(log?.done ? 0 : 1)} aria-pressed={!!log?.done} aria-label={`Selesai: ${h.name}`}>
            <Check size={18} />
          </button>
        )}
      </span>
      {open && steps.length > 0 && (
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button aria-pressed={checked.includes(s.id)} onClick={() => toggle(s.id)}>
                <span className="num">{checked.includes(s.id) ? <Check size={15} /> : i + 1}</span>
                <span><strong>{s.title}{s.optional && <em> opsional</em>}</strong>{s.note && <small>{s.note}</small>}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}
