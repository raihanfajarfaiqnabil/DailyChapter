import { ask } from '../components/Dialog';
import { AiEntry } from '../components/AiEntry';
import { useState } from 'react';
import { Archive, ArchiveRestore, CircleCheck, Pencil, Plus, ScanText, Trash2 } from 'lucide-react';
import { DAY_SHORT } from '../lib/date';
import { timesOf } from '../lib/times';
import { iconFor, toneFor } from '../components/icons';
import { TemplateList } from '../components/TemplateList';
import { deleteHabit, saveHabit, withStatus } from '../lib/store';
import type { Data, Habit, Status } from '../lib/types';

const describe = (h: Habit) => {
  const s = h.schedule;
  const when = s.type === 'weekly' ? `${s.times} kali seminggu`
    : s.days.length === 7 ? 'Setiap hari'
    : [1, 2, 3, 4, 5, 6, 0].filter((d) => s.days.includes(d)).map((d) => DAY_SHORT[d]).join(', ');
  return h.target > 1 ? `${when}, ${h.target} ${h.unit}`.trim() : when;
};

const TABS: [Status, string][] = [['active', 'Aktif'], ['completed', 'Selesai'], ['archived', 'Arsip']];

export function Habits({ data, today, onNew, onEdit }: { data: Data; today: string; onNew: (preset?: Partial<Habit>) => void; onEdit: (h: Habit) => void }) {
  const [tab, setTab] = useState<Status>('active');
  const list = data.habits.filter((h) => h.status === tab);
  const move = (h: Habit, status: Status) => saveHabit(withStatus(h, status, today));

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>Kebiasaan</h1>
        <button className="primary" onClick={() => onNew()}><Plus size={18} /> Tambah</button>
      </header>
      <AiEntry topic="kebiasaan" title="Buat kebiasaan dengan AI" hint="Ketik atau foto daftar rutinitasmu" />
      <a className="scan-link" href="#/scan"><ScanText size={20} /><span><strong>Scan teks</strong><small>Tempel daftar, jadi kebiasaan otomatis</small></span></a>
      <div className="segmented" role="group" aria-label="Status">
        {TABS.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {!list.length && (
        <p className="muted">
          {tab === 'active' ? 'Belum ada kebiasaan aktif. Tekan Tambah untuk memulai.'
            : tab === 'completed' ? 'Kebiasaan yang sudah tuntas akan tersimpan di sini.'
            : 'Arsip kosong. Mengarsipkan tidak menghapus riwayat.'}
        </p>
      )}
      <ul className="list">
        {list.map((h) => {
          const Icon = iconFor(h.icon);
          return (
            <li key={h.id} className={`habit manage ${h.kind}`}>
              <span className={`habit-icon ${toneFor(h.icon)}`}><Icon size={20} /></span>
              <span className="habit-text">
                <strong>{h.name}</strong>
                <small>{h.kind === 'build' ? 'Dibangun' : 'Dikurangi'}{h.category && `, ${h.category}`}</small>
                <small>{h.steps && `${h.steps.length} langkah, `}{describe(h)}{h.reminder && `, jam ${timesOf(h).join(', ')}`}</small>
                {h.description && <small>{h.description}</small>}
              </span>
              <span className="habit-actions">
                <button className="icon-btn" onClick={() => onEdit(h)} aria-label={`Ubah ${h.name}`} title="Ubah"><Pencil size={18} /></button>
                {h.status === 'active' ? (
                  <>
                    <button className="icon-btn" onClick={() => move(h, 'completed')} aria-label={`Tandai tuntas ${h.name}`} title="Tandai tuntas"><CircleCheck size={18} /></button>
                    <button className="icon-btn" onClick={() => move(h, 'archived')} aria-label={`Arsipkan ${h.name}`} title="Arsipkan"><Archive size={18} /></button>
                  </>
                ) : (
                  <>
                    <button className="icon-btn" onClick={() => move(h, 'active')} aria-label={`Aktifkan lagi ${h.name}`} title="Aktifkan lagi"><ArchiveRestore size={18} /></button>
                    <button className="icon-btn" title="Hapus permanen" aria-label={`Hapus permanen ${h.name}`}
                      onClick={() => void ask(`Hapus "${h.name}" beserta seluruh riwayatnya? Ini tidak bisa dibatalkan.`, { ok: 'Hapus', danger: true }).then((ok) => ok && deleteHabit(h.id))}>
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {tab === 'active' && (
        <>
          <h2>Templat rutinitas</h2>
          <TemplateList onPick={onNew} />
        </>
      )}
    </div>
  );
}
