import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { tasksFor } from '../lib/daily';
import { addTask, changeTask } from '../lib/store';
import type { Data } from '../lib/types';

export function Tasks({ data, date, today }: { data: Data; date: string; today: string }) {
  const [text, setText] = useState('');
  const list = tasksFor(data, date, today);
  return (
    <section className="card tasks" aria-label="Tugas">
      <h2>{date === today ? 'Tugas hari ini' : 'Tugas'}</h2>
      {list.length > 0 && (
        <ul>
          {list.map(([id, t]) => (
            <li key={id} className={t.done ? 'done' : ''}>
              <button className="tick" aria-pressed={t.done} aria-label={`Selesai: ${t.text}`}
                onClick={() => changeTask(id, t.done ? { done: false } : { done: true, date })}>{t.done && <Check size={16} />}</button>
              <span>{t.text}{!t.done && t.date < today && <small>terbawa</small>}</span>
              <button className="drop" aria-label={`Hapus: ${t.text}`} onClick={() => changeTask(id, { gone: true })}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) addTask(text.trim(), date);
        setText('');
      }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder="Tambah tugas" aria-label="Tugas baru" />
        <button className="round" aria-label="Tambah tugas"><Plus size={20} /></button>
      </form>
    </section>
  );
}
