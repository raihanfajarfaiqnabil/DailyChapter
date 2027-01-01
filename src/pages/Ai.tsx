import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, CalendarPlus, Check, Languages, Menu, Mic, Plus, ReceiptText, SendHorizontal, Sparkles, SquarePen, Target, X } from 'lucide-react';
import { HINT, TOPIC } from '../components/AiEntry';
import { toast } from '../components/Toaster';
import { applyActions, describe } from '../lib/actions';
import type { Image, Message } from '../lib/chat';
import { MODES, progressSummary, type Mode } from '../lib/coach';
import { format, toKey } from '../lib/date';
import { tidy } from '../lib/tidy';
import { shrink } from '../lib/media';
import { chatQuota, EXTRA_CHATS } from '../lib/quota';
import { askPermission } from '../lib/reminders';
import { balance } from '../lib/rewards';
import { loadCloud, useSession } from '../lib/session';
import { buy } from '../lib/store';
import type { Data } from '../lib/types';

const CHAT = 'dailychapter:ai';
const USED = 'dailychapter:ai-pakai';
const AGREE = 'dailychapter:ai-setuju';
const MODE = 'dailychapter:ai-mode';
const SHARE = 'dailychapter:ai-progres';
const IDEAS = [
  { icon: CalendarPlus, text: 'Masukkan jadwal kuliahku dari foto', photo: true },
  { icon: ReceiptText, text: 'Catat pengeluaran dari struk', photo: true },
  { icon: Target, text: 'Evaluasi kebiasaanku hari ini' },
  { icon: Languages, text: 'Latih aku percakapan bahasa Inggris' },
  { icon: BookOpen, text: 'Uji aku dengan lima soal' },
];

const SHARED = 'Kebiasaan, target berhenti (termasuk PMO, rokok, judi), tugas, jadwal, dan keuangan bulan ini dikirim ke Google Gemini. Catatan harian tidak ikut.';

const read = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
};

const toImage = async (file: File): Promise<Image & { url: string }> => {
  const blob = await shrink(file, 1600);
  const url = await new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = fail;
    reader.readAsDataURL(blob);
  });
  const [head, data] = url.split(',');
  const mime = head.slice(5, head.indexOf(';'));
  if (!/^image\/(jpeg|png|webp)$/.test(mime) || data.length > 3_500_000) throw new Error('Pakai foto JPG atau PNG yang tidak terlalu besar.');
  return { mime, data, url };
};

/** Dikte suara; hanya muncul bila browser mendukung. */
const Recognition = (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

export function Ai({ data }: { data: Data }) {
  const { user, ready } = useSession();
  const [agreed, setAgreed] = useState(() => localStorage.getItem(AGREE) === '1');
  const [messages, setMessages] = useState<Message[]>(() => read(CHAT, []));
  const [text, setText] = useState('');
  const [image, setImage] = useState<(Image & { url: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint] = useState(() => sessionStorage.getItem(HINT) ?? '');
  const [topic] = useState(() => sessionStorage.getItem(TOPIC) ?? '');
  const [mode, setMode] = useState<Mode>(() => MODES.find((m) => m.id === localStorage.getItem(MODE))?.id ?? 'umum');
  const [share, setShare] = useState(() => localStorage.getItem(SHARE) === '1');
  const end = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const today = toKey(new Date());
  const [used, setUsed] = useState(() => { const u = read(USED, { day: '', n: 0 }); return u.day === toKey(new Date()) ? u.n : 0; });
  const left = Math.max(0, chatQuota(data, today) - used);

  useEffect(() => void loadCloud(), []);
  useEffect(() => { sessionStorage.removeItem(HINT); sessionStorage.removeItem(TOPIC); }, []);
  useEffect(() => {
    localStorage.setItem(CHAT, JSON.stringify(messages.slice(-40)));
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, busy]);

  const send = async (question: string) => {
    const value = question.trim() || (image ? hint || 'Baca foto ini dan siapkan catatannya.' : '');
    if (!value || busy) return;
    if (!user) return void (location.hash = '#/masuk');
    if (!left) return toast('Jatah hari ini habis. Tukar poin untuk menambah.');
    const photo = image;
    const next: Message[] = [...messages, { role: 'user', text: value, photo: !!photo }];
    setMessages(next);
    setText('');
    setImage(null);
    setBusy(true);
    try {
      const answer = await (await import('../lib/chat')).askAi(next, mode, share ? progressSummary(data) : '', photo ? { mime: photo.mime, data: photo.data } : undefined, topic);
      setMessages([...next, answer]);
      setUsed(used + 1);
      localStorage.setItem(USED, JSON.stringify({ day: today, n: used + 1 }));
    } catch (e) {
      // Cadangan di HP: pertanyaan yang sama pernah dijawab.
      const i = photo ? -1 : messages.findIndex((m, k) => m.role === 'user' && !m.photo && m.text.toLowerCase() === value.toLowerCase() && messages[k + 1]?.role === 'ai');
      if (i >= 0) setMessages([...next, { ...messages[i + 1], actions: [], cached: true }]);
      else {
        setMessages(messages);
        setText(question);
        setImage(photo);
        toast(e instanceof Error ? e.message : 'AI belum bisa dihubungi.');
      }
    }
    setBusy(false);
  };

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      setImage(await toImage(file));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Foto tidak bisa dibaca.');
    }
  };
  const dictate = () => {
    const rec = new Recognition();
    rec.lang = mode === 'english' ? 'en-US' : 'id-ID';
    rec.onresult = (e: any) => setText((t) => `${t} ${e.results[0][0].transcript}`.trim());
    rec.onend = () => setListening(false);
    rec.onerror = () => toast('Suara tidak tertangkap.');
    setListening(true);
    rec.start();
  };
  const save = (index: number) => {
    const actions = messages[index].actions!;
    if (actions.some((a) => a.time)) void askPermission();
    const count = applyActions(actions);
    setMessages(messages.map((m, i) => (i === index ? { ...m, saved: true } : m)));
    toast(count ? `${count} catatan disimpan.` : 'Semua sudah ada sebelumnya.');
  };
  const drop = (index: number, item: number) => setMessages(messages.map((m, i) => (i === index ? { ...m, actions: m.actions!.filter((_, k) => k !== item) } : m)));

  if (!agreed) return (
    <div className="page narrow">
      <header className="page-head"><h1>DailyChapter AI</h1></header>
      <section className="card ai-intro">
        <Sparkles size={40} />
        <p>Teman tanya untuk kebiasaan, belajar, dan motivasi. Bisa membaca foto jadwal atau struk.</p>
        <p>Sebelum mulai: pertanyaan dan jawaban <strong>disimpan</strong> oleh DailyChapter dan bisa dibaca pemilik aplikasi untuk melatih dan memperbaiki AI. Pertanyaan dan foto yang kamu kirim diproses Google Gemini. Jangan tulis atau foto kata sandi, nomor rekening, atau rahasia pribadi.</p>
        <button className="primary" onClick={() => { localStorage.setItem(AGREE, '1'); setAgreed(true); }}>Setuju dan mulai</button>
        <a className="link" href="#/privasi">Baca Syarat & privasi</a>
      </section>
    </div>
  );

  return (
    <div className="page narrow ai">
      <header className="gpt-head">
        <button className="round" onClick={() => setPanel(!panel)} aria-expanded={panel} aria-label="Pengaturan AI"><Menu size={20} /></button>
        <span className="pill">{MODES.find((m) => m.id === mode)!.label}, sisa {left}</span>
        <button className="round" onClick={() => messages.length && confirm('Mulai obrolan baru? Obrolan ini dihapus dari HP.') && setMessages([])} aria-label="Obrolan baru"><SquarePen size={20} /></button>
      </header>
      {panel && (
        <section className="card ai-panel">
          <div className="chips" role="group" aria-label="Mode">
            {MODES.map((m) => <button key={m.id} aria-pressed={mode === m.id} onClick={() => { localStorage.setItem(MODE, m.id); setMode(m.id); }}>{m.label}</button>)}
          </div>
          <label className="share">
            <input type="checkbox" checked={share} onChange={(e) => { localStorage.setItem(SHARE, e.target.checked ? '1' : '0'); setShare(e.target.checked); }} />
            <span>Sertakan dataku<small>{SHARED}</small></span>
          </label>
          <button className="link" onClick={() => {
            if (balance(data) < EXTRA_CHATS.cost) return toast(`Perlu ${EXTRA_CHATS.cost} poin.`);
            if (confirm(`Tukar ${EXTRA_CHATS.cost} poin untuk ${EXTRA_CHATS.count} pertanyaan tambahan hari ini?`)) buy('ai-chat', 'Tambahan AI', EXTRA_CHATS.cost);
          }}>Tambah pertanyaan dengan poin</button>
        </section>
      )}
      <div className="chat" aria-live="polite">
        {!messages.length && (
          <div className="gpt-hello">
            <h1>{hint || `${format(today, { weekday: 'long' })}! Apa rencananya?`}</h1>
            {!share && (
              <div className="card consent">
                <p><strong>Biar AI paham kondisimu</strong>{SHARED} Jawabannya ikut tersimpan terenkripsi.</p>
                <button className="primary" onClick={() => { localStorage.setItem(SHARE, '1'); setShare(true); }}>Izinkan</button>
              </div>
            )}
            <div className="ideas">
              {IDEAS.map(({ icon: Icon, text: idea, photo }) => (
                <button key={idea} onClick={() => (photo ? picker.current?.click() : void send(idea))}><Icon size={19} />{idea}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.photo && <small>Foto terkirim</small>}
            {m.role === 'ai' ? tidy(m.text) : m.text}
            {m.cached && <small>Jawaban tersimpan</small>}
            {!!m.actions?.length && (
              <div className="proposals">
                {m.actions.map((a, k) => (
                  <div key={k}>
                    <span><strong>{a.title}</strong><small>{describe(a)}</small></span>
                    {!m.saved && <button onClick={() => drop(i, k)} aria-label={`Buang ${a.title}`}><X size={16} /></button>}
                  </div>
                ))}
                <button className="primary" disabled={m.saved} onClick={() => save(i)}>{m.saved ? <><Check size={18} /> Tersimpan</> : `Simpan ${m.actions.length} catatan`}</button>
              </div>
            )}
          </div>
        ))}
        {busy && <div className="bubble ai typing" aria-label="Sedang menjawab"><i /><i /><i /></div>}
        <div ref={end} />
      </div>
      {!user && ready && <a className="card join" href="#/masuk">Masuk untuk bertanya.</a>}
      <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(text); }}>
        {image && <div className="attach"><img src={image.url} alt="Foto yang akan dikirim" /><button type="button" onClick={() => setImage(null)} aria-label="Buang foto"><X size={14} /></button></div>}
        <button type="button" className="plain" onClick={() => picker.current?.click()} aria-label="Lampirkan foto"><Plus size={22} /></button>
        <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        <input value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder="Tanya apa saja" aria-label="Pertanyaan" />
        {Recognition && <button type="button" className={listening ? 'plain on' : 'plain'} onClick={dictate} disabled={listening} aria-label="Bicara"><Mic size={20} /></button>}
        <button className="send" disabled={busy || (!text.trim() && !image)} aria-label="Kirim"><SendHorizontal size={19} /></button>
      </form>
    </div>
  );
}
