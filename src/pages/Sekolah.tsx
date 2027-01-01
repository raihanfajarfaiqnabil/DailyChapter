import { AiEntry } from '../components/AiEntry';
import { useEffect, useState, type FormEvent } from 'react';
import { BookOpenCheck, Check, Lock, X } from 'lucide-react';
import { toast } from '../components/Toaster';
import { Blocker, type App } from '../lib/block';
import { DAY_SHORT, format } from '../lib/date';
import { isNative } from '../lib/native';
import { askPermission } from '../lib/reminders';
import { activeStudy, schoolItems } from '../lib/school';
import { changeSchool, saveSchool } from '../lib/store';
import { loadStudy, saveStudyLocal, syncStudy } from '../lib/study';
import type { Data, SchoolItem } from '../lib/types';

const TABS = ['Jadwal', 'Tugas & ujian', 'Belajar'] as const;
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const dayText = (days: number[] = []) => ORDER.filter((d) => days.includes(d)).map((d) => DAY_SHORT[d]).join(', ');

export function Sekolah({ data }: { data: Data }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Jadwal');
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [time, setTime] = useState('');
  const [end, setEnd] = useState('');
  const [due, setDue] = useState('');
  const [study, setStudy] = useState(loadStudy);
  const [apps, setApps] = useState<App[]>([]);
  const [granted, setGranted] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!isNative || tab !== 'Belajar') return;
    void Blocker.status().then((s) => setGranted(s.granted)).catch(() => setGranted(false));
    void Blocker.listApps().then((r) => setApps(r.apps.sort((a, b) => a.name.localeCompare(b.name)))).catch(() => {});
  }, [tab]);

  const running = activeStudy(data, now);
  const manual = study.until > now.getTime();
  const locked = !!running || manual;

  const add = async (item: Omit<SchoolItem, 'at'>) => {
    saveSchool(item);
    setTitle('');
    setDue('');
    if (!(await askPermission())) toast('Izinkan notifikasi agar pengingat muncul.');
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = title.trim();
    if (tab === 'Tugas & ujian') {
      if (!name || !due) return toast('Isi nama dan tenggatnya.');
      void add({ kind: 'due', title: name, due });
      return;
    }
    if (!days.length || !time || (tab === 'Belajar' && (!end || end === time))) return toast('Pilih hari dan jamnya.');
    if (tab === 'Jadwal') {
      if (!name) return toast('Isi nama mata kuliah atau pelajaran.');
      void add({ kind: 'class', title: name, days, time });
    } else void add({ kind: 'study', title: name || 'Belajar', days, time, end });
  };
  const updateStudy = (next: Partial<typeof study>) => {
    const value = { ...study, ...next };
    setStudy(value);
    saveStudyLocal(value);
    syncStudy(data);
  };
  const startNow = (minutes: number) => {
    if (confirm(`Mulai belajar ${minutes} menit? Aplikasi lain dikunci sampai waktunya habis.`)) updateStudy({ until: Date.now() + minutes * 60_000 });
  };

  const items = schoolItems(data, tab === 'Jadwal' ? 'class' : tab === 'Belajar' ? 'study' : 'due');

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Kuliah & sekolah</h1></header>
      <AiEntry topic="sekolah" title="Isi jadwal dengan AI" hint="Kirim foto jadwal kuliah atau sekolahmu" />
      <div className="segmented" role="group" aria-label="Bagian">
        {TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === 'Belajar' && (
        <>
          {locked && (
            <section className="card study-now">
              <Lock size={24} />
              <div>
                <strong>{running ? running.title : 'Belajar'} sedang berjalan</strong>
                <small>Sampai {running ? running.end : new Date(study.until).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
              </div>
            </section>
          )}
          {!isNative && <p className="muted">Penguncian aplikasi hanya bekerja di APK Android. Di web hanya pengingatnya.</p>}
          {isNative && !granted && (
            <section className="card">
              <p>Supaya aplikasi lain bisa dikunci, beri izin blokir dulu.</p>
              <a className="primary" href="#/blokir">Beri izin</a>
            </section>
          )}
          {!locked && (
            <section className="card">
              <h2>Belajar sekarang</h2>
              <div className="chips">{[25, 50, 90].map((m) => <button key={m} onClick={() => startNow(m)}>{m} menit</button>)}</div>
            </section>
          )}
        </>
      )}

      {items.length > 0 ? (
        <ul className="rows">
          {items.map(([id, x]) => (
            <li key={id} className="school-item">
              {x.kind === 'due' ? (
                <button className="tick" aria-pressed={!!x.done} aria-label={`Selesai: ${x.title}`} onClick={() => changeSchool(id, { done: !x.done })}>{x.done && <Check size={16} />}</button>
              ) : <BookOpenCheck size={22} />}
              <span className={x.done ? 'done' : ''}>
                <strong>{x.title}</strong>
                <small>{x.kind === 'due' ? `${format(x.due!.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' })}, ${x.due!.slice(11)}`
                  : x.kind === 'class' ? `${dayText(x.days)}, berangkat ${x.time}` : `${dayText(x.days)}, ${x.time} sampai ${x.end}`}</small>
              </span>
              <button className="drop" disabled={x.kind === 'study' && locked} aria-label={`Hapus ${x.title}`} onClick={() => confirm(`Hapus ${x.title}?`) && changeSchool(id, { gone: true })}><X size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{tab === 'Jadwal' ? 'Belum ada jadwal. Tambahkan di bawah.' : tab === 'Belajar' ? 'Belum ada jadwal belajar.' : 'Belum ada tugas atau ujian.'}</p>}

      <form className="card money-form" onSubmit={submit}>
        <input value={title} maxLength={50} onChange={(e) => setTitle(e.target.value)} aria-label="Nama"
          placeholder={tab === 'Jadwal' ? 'Mata kuliah / pelajaran' : tab === 'Belajar' ? 'Belajar apa? (boleh kosong)' : 'Tugas atau ujian apa?'} />
        {tab === 'Tugas & ujian' ? (
          <label>Tenggat<input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></label>
        ) : (
          <>
            <div className="days" role="group" aria-label="Hari">
              {ORDER.map((d) => <button type="button" key={d} aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{DAY_SHORT[d]}</button>)}
            </div>
            <div className="times">
              <label>{tab === 'Jadwal' ? 'Jam berangkat' : 'Mulai'}<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
              {tab === 'Belajar' && <label>Selesai<input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label>}
            </div>
          </>
        )}
        <button className="primary">Tambah</button>
        <p className="muted">{tab === 'Jadwal' ? 'Pengingat berbunyi 3, 2, dan 1 jam sebelum berangkat, lalu saat berangkat.'
          : tab === 'Belajar' ? 'Selama jam belajar, aplikasi lain dikunci. Telepon, jam, keyboard, dan Setelan tetap bisa dibuka.'
          : 'Diingatkan sehari sebelumnya dan 3 jam sebelum tenggat.'}</p>
      </form>

      {tab === 'Belajar' && apps.length > 0 && (
        <section className="card">
          <h2>Tetap boleh dibuka <small>{study.allow.length} dipilih</small></h2>
          <p className="muted">Misalnya WhatsApp kelas, Google Classroom, atau browser.</p>
          <ul className="app-list">
            {apps.map((a) => (
              <li key={a.id}><label className="switch"><input type="checkbox" disabled={locked} checked={study.allow.includes(a.id)}
                onChange={() => updateStudy({ allow: study.allow.includes(a.id) ? study.allow.filter((x) => x !== a.id) : [...study.allow, a.id] })} /> {a.name}</label></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
