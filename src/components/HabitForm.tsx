import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { DAY_SHORT, toKey } from '../lib/date';
import { isNative } from '../lib/native';
import { askPermission } from '../lib/reminders';
import { saveHabit } from '../lib/store';
import type { Habit } from '../lib/types';
import { ICONS, ICON_LABELS } from './icons';
import { TimesEditor } from './TimesEditor';
import { StepsEditor } from './StepsEditor';

const CATEGORIES = ['Kesehatan', 'Kebugaran', 'Belajar', 'Perawatan diri', 'Tidur', 'Produktivitas', 'Keuangan', 'Ibadah'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export const newHabit = (over: Partial<Habit> = {}): Habit => ({
  id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  name: '', description: '', category: '', icon: 'book', kind: 'build',
  schedule: { type: 'days', days: [...ORDER] }, target: 1, unit: '',
  startDate: toKey(new Date()), status: 'active', pauses: [], ...over,
});

export function HabitForm({ initial, isNew, onClose }: { initial: Habit; isNew: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [h, setH] = useState(initial);
  const [error, setError] = useState('');
  const set = (patch: Partial<Habit>) => {
    setH((prev) => ({ ...prev, ...patch }));
    setError('');
  };
  useEffect(() => ref.current?.showModal(), []);
  const [notice, setNotice] = useState('');
  const toggleReminder = async (on: boolean) => {
    set({ reminder: on ? '07:00' : undefined, extraTimes: undefined });
    setNotice('');
    if (on && !(await askPermission())) setNotice('Notifikasi belum diizinkan. Aktifkan di pengaturan peramban agar pengingat muncul.');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!h.name.trim()) return setError('Beri nama kebiasaan ini.');
    if (h.schedule.type === 'days' && !h.schedule.days.length) return setError('Pilih minimal satu hari.');
    const reduce = h.kind === 'reduce';
    const steps = reduce ? [] : (h.steps ?? []).filter((s) => s.title.trim());
    // Templat sudah membawa jam, jadi izin diminta saat disimpan.
    if (h.reminder) void askPermission();
    saveHabit({
      ...h,
      name: h.name.trim(),
      target: reduce || steps.length ? 1 : Math.max(1, Math.round(h.target) || 1),
      unit: reduce || steps.length ? '' : h.unit.trim(),
      steps: steps.length ? steps : undefined,
    });
    onClose();
  };

  const s = h.schedule;
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} aria-labelledby="form-title">
      <form onSubmit={submit} noValidate>
        <header className="sheet-head">
          <h2 id="form-title">{isNew ? 'Kebiasaan baru' : 'Ubah kebiasaan'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        </header>

        <div className="segmented" role="group" aria-label="Jenis">
          <button type="button" aria-pressed={h.kind === 'build'} onClick={() => set({ kind: 'build' })}>Dibangun</button>
          <button type="button" aria-pressed={h.kind === 'reduce'} onClick={() => set({ kind: 'reduce' })}>Dikurangi</button>
        </div>

        <label>Nama
          <input value={h.name} maxLength={60} onChange={(e) => set({ name: e.target.value })}
            placeholder={h.kind === 'build' ? 'Membaca 20 menit' : 'Tanpa ponsel setelah jam 22'} />
        </label>
        <label>Deskripsi (opsional)
          <textarea rows={2} value={h.description} maxLength={200} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <label>Kategori (opsional)
          <input list="categories" value={h.category} maxLength={30} onChange={(e) => set({ category: e.target.value })} />
          <datalist id="categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        </label>

        <fieldset>
          <legend>Ikon</legend>
          <div className="icon-grid">
            {Object.entries(ICONS).map(([key, Icon]) => (
              <button key={key} type="button" aria-pressed={h.icon === key} aria-label={ICON_LABELS[key as keyof typeof ICONS]}
                onClick={() => set({ icon: key })}><Icon size={18} /></button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Frekuensi</legend>
          <div className="segmented">
            <button type="button" aria-pressed={s.type === 'days'} onClick={() => set({ schedule: { type: 'days', days: [...ORDER] } })}>Hari tertentu</button>
            <button type="button" aria-pressed={s.type === 'weekly'} onClick={() => set({ schedule: { type: 'weekly', times: 3 } })}>Kali per minggu</button>
          </div>
          {s.type === 'days' ? (
            <div className="days">
              {ORDER.map((d) => (
                <button key={d} type="button" aria-pressed={s.days.includes(d)}
                  onClick={() => set({ schedule: { type: 'days', days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d] } })}>
                  {DAY_SHORT[d]}
                </button>
              ))}
            </div>
          ) : (
            <label>Berapa kali seminggu
              <select value={s.times} onChange={(e) => set({ schedule: { type: 'weekly', times: Number(e.target.value) } })}>
                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} kali</option>)}
              </select>
            </label>
          )}
        </fieldset>

        {h.kind === 'build' && <StepsEditor steps={h.steps ?? []} onChange={(steps) => set({ steps })} />}

        {h.kind === 'build' && !h.steps?.length && (
          <div className="row2">
            <label>Target per hari
              <input type="number" min={1} max={999} inputMode="numeric" value={h.target || ''} onChange={(e) => set({ target: Number(e.target.value) })} />
            </label>
            <label>Satuan
              <input value={h.unit} maxLength={16} placeholder="gelas, halaman" onChange={(e) => set({ unit: e.target.value })} />
            </label>
          </div>
        )}

        <label>Mulai tanggal
          <input type="date" value={h.startDate} onChange={(e) => e.target.value && set({ startDate: e.target.value })} />
        </label>

        <fieldset>
          <legend>Pengingat</legend>
          <label className="switch">
            <input type="checkbox" checked={!!h.reminder} onChange={(e) => void toggleReminder(e.target.checked)} />
            Ingatkan saya di hari terjadwal
          </label>
          {h.reminder && (
            <>
              <TimesEditor habit={h} onChange={set} />
              <small>{isNative ? 'Alarm berbunyi walau aplikasi ditutup. Izinkan "Alarm & pengingat" agar tepat waktu.' : 'Di web, pengingat muncul selama aplikasi masih terbuka. Pakai APK Android agar tetap berbunyi saat ditutup.'}</small>
              {notice && <p className="error" role="alert">{notice}</p>}
            </>
          )}
        </fieldset>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit">{isNew ? 'Tambah kebiasaan' : 'Simpan perubahan'}</button>
      </form>
    </dialog>
  );
}
