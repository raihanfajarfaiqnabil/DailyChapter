import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { completeLog, stepLog } from '../lib/steps';
import { setLog } from '../lib/store';
import { getLog, streak, weekCount } from '../lib/stats';
import type { Data, Habit } from '../lib/types';
import { iconFor, toneFor } from './icons';

/** Satu kotak per kebiasaan: ketuk kotaknya kalau sudah selesai. */
export function HabitTile({ data, habit: h, date, today }: { data: Data; habit: Habit; date: string; today: string }) {
  const log = getLog(data, h.id, date);
  const Icon = iconFor(h.icon);
  const count = log?.count ?? 0;
  const steps = h.steps ?? [];
  const checked = log?.steps ?? [];
  const reduce = h.kind === 'reduce';
  const [open, setOpen] = useState(false);
  const s = streak(data, h, today);

  const sub = log?.slip ? 'Terpeleset. Besok halaman baru.'
    : steps.length ? (log?.done ? 'Selesai' : `${checked.length} dari ${steps.length} langkah`)
    : h.target > 1 ? `${count} dari ${h.target} ${h.unit}`.trim()
    : log?.done ? (reduce ? 'Berhasil ditahan' : 'Selesai')
    : h.schedule.type === 'weekly' ? `${weekCount(data, h, date)} dari ${h.schedule.times} minggu ini`
    : h.reminder ? `Jam ${h.reminder}` : reduce ? 'Cek hari ini' : 'Kapan saja';

  const tap = () => {
    if (steps.length) setOpen(true);
    else if (h.target > 1) {
      if (!log?.done) setLog(h.id, date, { count: count + 1, done: count + 1 >= h.target });
    } else setLog(h.id, date, log?.done ? null : { count: 1, done: true });
  };

  return (
    <li className={`tile ${toneFor(h.icon)} ${log?.done ? 'done' : ''} ${log?.slip ? 'slip' : ''}`}>
      {!reduce && (
        <button className="tile-hit" onClick={tap}
          aria-pressed={h.target > 1 && !steps.length ? undefined : !!log?.done}
          aria-label={steps.length ? `Buka langkah ${h.name}` : h.target > 1 ? `Tambah ${h.name}` : `Selesai: ${h.name}`} />
      )}
      <span className="tile-top">
        <Icon size={34} strokeWidth={1.8} />
        <span className="mark" aria-hidden="true">{log?.done ? <Check size={20} strokeWidth={3} /> : log?.slip ? <X size={18} /> : h.target > 1 && !steps.length ? <Plus size={20} strokeWidth={2.5} /> : null}</span>
      </span>
      <span className="tile-text">
        {s.current > 1 && <em>{s.current} {s.unit} beruntun</em>}
        <strong>{h.name}</strong>
        <small>{sub}</small>
        {h.target > 1 && !steps.length && <span className="meter"><i style={{ width: `${Math.min(100, (count / h.target) * 100)}%` }} /></span>}
      </span>
      {h.target > 1 && !steps.length && count > 0 && (
        <button className="tile-minus" onClick={() => setLog(h.id, date, count === 1 ? null : { count: count - 1, done: false })} aria-label={`Kurangi ${h.name}`}><Minus size={16} /></button>
      )}
      {reduce && (
        <span className="tile-choice">
          {log ? (
            <button onClick={() => setLog(h.id, date, null)} aria-label={`Batalkan catatan ${h.name}`}><RotateCcw size={15} /> Ubah</button>
          ) : (
            <>
              <button className="yes" onClick={() => setLog(h.id, date, { count: 1, done: true })} aria-label={`Berhasil menahan: ${h.name}`}>Berhasil</button>
              <button onClick={() => setLog(h.id, date, { count: 0, done: false, slip: true })}>Terpeleset</button>
            </>
          )}
        </span>
      )}
      {open && <StepsSheet habit={h} date={date} checked={checked} done={!!log?.done} onClose={() => setOpen(false)} />}
    </li>
  );
}

function StepsSheet({ habit: h, date, checked, done, onClose }: { habit: Habit; date: string; checked: string[]; done: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const toggle = (id: string) => setLog(h.id, date, stepLog(h, checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id]));

  return (
    <dialog ref={ref} className="sheet" aria-label={`Langkah ${h.name}`} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet-body">
        <header><h2>{h.name}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={20} /></button></header>
        <ol className="steps">
          {h.steps!.map((s, i) => (
            <li key={s.id}>
              <button aria-pressed={checked.includes(s.id)} onClick={() => toggle(s.id)}>
                <span className="num">{checked.includes(s.id) ? <Check size={15} /> : i + 1}</span>
                <span><strong>{s.title}{s.optional && <em> opsional</em>}</strong>{s.note && <small>{s.note}</small>}</span>
              </button>
            </li>
          ))}
        </ol>
        <button className={done ? 'secondary' : 'primary'} onClick={() => { setLog(h.id, date, done ? null : completeLog(h)); onClose(); }}>
          {done ? 'Batalkan selesai' : 'Sudah semua'}
        </button>
      </div>
    </dialog>
  );
}
