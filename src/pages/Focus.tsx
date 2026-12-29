import { useEffect, useState } from 'react';
import { Ring } from '../components/Ring';
import { startFocus, stopFocus, useFocus } from '../lib/focus';
import { isNative } from '../lib/native';
import { askPermission } from '../lib/reminders';
import type { Data } from '../lib/types';

const PRESETS = [5, 10, 15, 25];

export function Focus({ data }: { data: Data }) {
  const focus = useFocus();
  const [minutes, setMinutes] = useState(15);
  const [habitId, setHabitId] = useState('');
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, []);

  const left = focus ? Math.max(0, Math.ceil((focus.end - Date.now()) / 1000)) : minutes * 60;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const linked = data.habits.filter((h) => h.status === 'active' && h.kind === 'build' && !h.steps?.length);
  const name = data.habits.find((h) => h.id === focus?.habitId)?.name;

  return (
    <div className="page narrow focus">
      <header className="page-head"><h1>Timer fokus</h1></header>
      <div className="dial">
        <Ring value={focus ? 1 - left / (focus.minutes * 60) : 0} label={`Sisa ${clock}`} />
        <strong role="timer">{clock}</strong>
        {name && <p className="muted">{name}</p>}
      </div>
      {focus ? (
        <button className="secondary" onClick={stopFocus}>Hentikan</button>
      ) : (
        <>
          <div className="segmented" role="group" aria-label="Lama">
            {PRESETS.map((m) => <button key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} mnt</button>)}
          </div>
          <label>Menit lain
            <input type="number" min={1} max={180} value={minutes} onChange={(e) => setMinutes(Math.min(180, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label>Catat untuk kebiasaan
            <select value={habitId} onChange={(e) => setHabitId(e.target.value)}>
              <option value="">Tidak dicatat</option>
              {linked.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
          <button className="primary" onClick={() => { void askPermission(); void startFocus(minutes, habitId || undefined); }}>Mulai</button>
        </>
      )}
      <p className="muted">{isNative ? 'Alarm berbunyi saat waktu habis, walau aplikasi ditutup.' : 'Di web, pemberitahuan selesai muncul selama DailyChapter terbuka.'}</p>
    </div>
  );
}
