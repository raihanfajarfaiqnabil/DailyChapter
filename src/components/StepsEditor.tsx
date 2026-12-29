import { ArrowUp, Plus, X } from 'lucide-react';
import type { Step } from '../lib/types';

export function StepsEditor({ steps, onChange }: { steps: Step[]; onChange: (steps: Step[]) => void }) {
  const edit = (i: number, patch: Partial<Step>) => onChange(steps.map((s, j) => (i === j ? { ...s, ...patch } : s)));
  const up = (i: number) => onChange(steps.map((s, j) => (j === i - 1 ? steps[i] : j === i ? steps[i - 1] : s)));

  return (
    <fieldset>
      <legend>Langkah (opsional)</legend>
      <ol className="step-editor">
        {steps.map((s, i) => (
          <li key={s.id}>
            <input value={s.title} maxLength={60} placeholder={`Langkah ${i + 1}`} aria-label={`Nama langkah ${i + 1}`} onChange={(e) => edit(i, { title: e.target.value })} />
            <textarea rows={2} value={s.note} maxLength={240} placeholder="Cara pemakaian atau catatan" aria-label={`Petunjuk langkah ${i + 1}`} onChange={(e) => edit(i, { note: e.target.value })} />
            <div>
              <label className="switch"><input type="checkbox" checked={!!s.optional} onChange={(e) => edit(i, { optional: e.target.checked })} />Opsional</label>
              <button type="button" className="icon-btn" disabled={!i} onClick={() => up(i)} aria-label={`Naikkan langkah ${i + 1}`}><ArrowUp size={16} /></button>
              <button type="button" className="icon-btn" onClick={() => onChange(steps.filter((_, j) => j !== i))} aria-label={`Hapus langkah ${i + 1}`}><X size={16} /></button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="secondary" onClick={() => onChange([...steps, { id: `l${Date.now().toString(36)}`, title: '', note: '' }])}>
        <Plus size={16} /> Tambah langkah
      </button>
    </fieldset>
  );
}
