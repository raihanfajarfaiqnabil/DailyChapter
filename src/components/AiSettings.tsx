import { useState, type FormEvent } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import { aiPrefs, saveAi } from '../lib/store';
import { tidy } from '../lib/tidy';
import type { Data } from '../lib/types';
import type { Panel } from './AiDrawer';
import { toast } from './Toaster';

const STYLES = [['default', 'Default'], ['profesional', 'Profesional'], ['ramah', 'Ramah'], ['lugas', 'Lugas'], ['nyentrik', 'Nyentrik'], ['efisien', 'Efisien'], ['sinis', 'Sinis']];
const LEVELS = [['warmth', 'Kehangatan'], ['energy', 'Antusiasme'], ['lists', 'Judul dan daftar'], ['emoji', 'Emoji']] as const;
const LEVEL_NAMES = ['Sedikit', 'Sedang', 'Banyak'];
const TITLES = { persona: 'Kepribadian', memory: 'Memori', library: 'Pustaka' };

export function AiSettings({ panel, data, onClose }: { panel: Panel; data: Data; onClose: () => void }) {
  const prefs = aiPrefs(data);
  const [draft, setDraft] = useState(prefs);
  const [note, setNote] = useState('');

  const save = () => {
    const { style, warmth, energy, lists, emoji, custom } = draft;
    saveAi({ style, warmth, energy, lists, emoji, custom: custom.trim() });
    toast('Tersimpan.');
    onClose();
  };
  const remember = (e: FormEvent) => {
    e.preventDefault();
    const value = note.trim();
    if (!value) return;
    saveAi({ memory: [...prefs.memory.filter((m) => m !== value), value].slice(-30) });
    setNote('');
  };

  return (
    <div className="composer ai-page" role="dialog" aria-modal="true" aria-label={TITLES[panel]}>
      <header>
        <button onClick={onClose} aria-label="Kembali"><ArrowLeft size={24} /></button>
        <h2>{TITLES[panel]}</h2>
        {panel === 'persona' && <button onClick={save} aria-label="Simpan"><Check size={24} /></button>}
      </header>

      {panel === 'persona' && (
        <>
          <section className="card rows">
            <label>Gaya dan nada
              <select value={draft.style} onChange={(e) => setDraft({ ...draft, style: e.target.value })}>{STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            {LEVELS.map(([key, label]) => (
              <label key={key}>{label}
                <span><small>{LEVEL_NAMES[draft[key]]}</small><input type="range" min={0} max={2} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })} /></span>
              </label>
            ))}
          </section>
          <label>Instruksi khusus
            <textarea rows={8} maxLength={1500} value={draft.custom} onChange={(e) => setDraft({ ...draft, custom: e.target.value })}
              placeholder="Contoh: Jangan otomatis setuju sama aku. Kalau ideku ada cacatnya, sebutkan dulu dari yang paling parah." />
          </label>
        </>
      )}

      {panel === 'memory' && (
        <>
          <p className="muted">AI membaca catatan ini di setiap obrolan. Isinya dikirim ke Google Gemini bersama pertanyaanmu.</p>
          <form className="remember" onSubmit={remember}>
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: Aku kuliah pagi tiap Senin" aria-label="Memori baru" />
            <button className="primary">Tambah</button>
          </form>
          {prefs.memory.map((m) => (
            <div className="card memo" key={m}><span>{m}</span><button onClick={() => saveAi({ memory: prefs.memory.filter((x) => x !== m) })} aria-label={`Lupakan ${m}`}><X size={18} /></button></div>
          ))}
          {!prefs.memory.length && <p className="muted empty">Belum ada memori.</p>}
        </>
      )}

      {panel === 'library' && (
        <>
          {prefs.library.map((item) => (
            <div className="card memo" key={item.id}><span className="caption">{tidy(item.text)}</span><button onClick={() => saveAi({ library: prefs.library.filter((x) => x.id !== item.id) })} aria-label="Hapus dari Pustaka"><X size={18} /></button></div>
          ))}
          {!prefs.library.length && <p className="muted empty">Simpan jawaban AI yang penting, nanti muncul di sini.</p>}
        </>
      )}
    </div>
  );
}
