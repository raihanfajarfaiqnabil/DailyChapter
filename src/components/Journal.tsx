import { setNote } from '../lib/store';
import type { Data } from '../lib/types';
import { MOODS } from '../lib/summary';

export function Journal({ data, date }: { data: Data; date: string }) {
  const note = data.notes?.[date];
  return (
    <details className="journal" open={!!(note?.text || note?.mood)}>
      <summary>Catatan hari ini</summary>
      <div className="moods" role="group" aria-label="Suasana hati">
        {MOODS.map((label, i) => (
          <button key={label} aria-pressed={note?.mood === i + 1} onClick={() => setNote(date, { mood: note?.mood === i + 1 ? 0 : i + 1 })}>{label}</button>
        ))}
      </div>
      <textarea rows={3} maxLength={2000} aria-label="Tulis catatan" placeholder="Apa yang terjadi di bab ini?"
        value={note?.text ?? ''} onChange={(e) => setNote(date, { text: e.target.value })} />
    </details>
  );
}
