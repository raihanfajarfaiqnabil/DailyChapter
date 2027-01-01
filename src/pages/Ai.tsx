import { ask } from '../components/Dialog';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookMarked, BookOpen, CalendarPlus, Camera, Check, Copy, Gauge, Image as Photo, Languages, Menu, Mic, Paperclip, Plus, ReceiptText, RotateCcw, SendHorizontal, Sparkles, SquarePen, Target, Volume2, X } from 'lucide-react';
import { AiDrawer, type Panel } from '../components/AiDrawer';
import { AiSettings } from '../components/AiSettings';
import { listChats, loadChats, newChat, saveChats, type Chat } from '../lib/chats';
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
import { aiPrefs, buy, saveAi } from '../lib/store';
import type { Data } from '../lib/types';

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

const asDataUrl = (blob: Blob) => new Promise<string>((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result));
  reader.onerror = fail;
  reader.readAsDataURL(blob);
});

interface Attached { name: string; url?: string; image?: Image; text?: string }

/** Foto diperkecil, PDF dikirim utuh, berkas teks disisipkan ke pertanyaan. */
const MAX_FILES = 6;
const attach = async (file: File): Promise<Attached> => {
  if (file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)) {
    if (file.size > 200_000) throw new Error('Berkas teks terlalu besar.');
    return { name: file.name, text: (await file.text()).slice(0, 3500) };
  }
  const isPhoto = file.type.startsWith('image/');
  const url = await asDataUrl(isPhoto ? await shrink(file, 1280) : file);
  const [head, data] = url.split(',');
  const mime = head.slice(5, head.indexOf(';'));
  if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(mime)) throw new Error('Pakai foto JPG atau PNG, PDF, atau berkas teks.');
  if (data.length > 3_500_000) throw new Error('Berkas terlalu besar. Batasnya sekitar 2,5 MB.');
  return { name: file.name, url: isPhoto ? url : undefined, image: { mime, data } };
};

/** Dikte suara; hanya muncul bila browser mendukung. */
const Recognition = (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

export function Ai({ data }: { data: Data }) {
  const { user, ready } = useSession();
  const [agreed, setAgreed] = useState(() => localStorage.getItem(AGREE) === '1');
  const [chats, setChats] = useState<Chat[]>(loadChats);
  // Datang dari halaman fitur: mulai obrolan baru agar topiknya tidak tercampur.
  const [current, setCurrent] = useState<Chat>(() => (sessionStorage.getItem(HINT) ? null : listChats(loadChats()).sort((a, b) => b.at - a.at)[0]) ?? newChat());
  const messages = current.messages;
  const [text, setText] = useState('');
  const [picks, setPicks] = useState<Attached[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [page, setPage] = useState<Panel | null>(null);
  const [plus, setPlus] = useState(false);
  const [deep, setDeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint] = useState(() => sessionStorage.getItem(HINT) ?? '');
  const [topic] = useState(() => sessionStorage.getItem(TOPIC) ?? '');
  const [mode, setMode] = useState<Mode>(() => MODES.find((m) => m.id === localStorage.getItem(MODE))?.id ?? 'umum');
  const [share, setShare] = useState(() => localStorage.getItem(SHARE) === '1');
  const end = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const today = toKey(new Date());
  const [used, setUsed] = useState(() => { const u = read(USED, { day: '', n: 0 }); return u.day === toKey(new Date()) ? u.n : 0; });
  const left = Math.max(0, chatQuota(data, today) - used);

  useEffect(() => void loadCloud(), []);
  useEffect(() => { sessionStorage.removeItem(HINT); sessionStorage.removeItem(TOPIC); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [messages, busy]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const keep = (list: Chat[]) => { saveChats(list); setChats(list); };
  /** Tulis pesan ke obrolan `chat`, walau pengguna sudah pindah ke obrolan lain. */
  const write = (chat: Chat, next: Message[]) => {
    const saved = { ...loadChats().find((c) => c.id === chat.id) ?? chat, messages: next, at: Date.now() };
    keep([saved, ...loadChats().filter((c) => c.id !== chat.id)]);
    setCurrent((open) => (open.id === chat.id ? saved : open));
  };

  const send = async (question: string, history = messages) => {
    const value = question.trim() || (picks.length ? hint || 'Baca berkas ini dan siapkan catatannya.' : '');
    if (!value || busy) return;
    if (!user) return void (location.hash = '#/masuk');
    if (!left) return toast('Jatah hari ini habis. Tukar poin untuk menambah.');
    const sent = picks;
    const chat = current;
    const full = [value, ...sent.flatMap((x) => (x.text ? [`Isi berkas ${x.name}:\n${x.text}`] : []))].join('\n\n');
    const images = sent.flatMap((x) => x.image ?? []);
    const next: Message[] = [...history, { role: 'user', text: value, photo: !!sent.length }];
    write(chat, next);
    setText('');
    setPicks([]);
    setBusy(true);
    try {
      const { library: _, at: __, ...prefs } = aiPrefs(data);
      const answer = await (await import('../lib/chat')).askAi([
        // AI perlu tahu apa yang sudah ia siapkan agar bisa memperbaikinya.
        ...next.slice(0, -1).map((m) => (m.actions?.length ? { ...m, text: `${m.text}\n(Catatan yang disiapkan: ${m.actions.map((a) => `${a.title}, ${describe(a)}`).join('; ')}. ${m.saved ? 'Sudah disimpan.' : 'Belum disimpan.'})` } : m)),
        { role: 'user', text: full.slice(0, 4000) },
      ], {
        mode, topic, deep, prefs, images, context: share ? progressSummary(data) : '',
      });
      write(chat, [...next, answer]);
      setUsed(used + 1);
      localStorage.setItem(USED, JSON.stringify({ day: today, n: used + 1 }));
    } catch (e) {
      // Cadangan di HP: pertanyaan yang sama pernah dijawab.
      const old = loadChats().flatMap((c) => c.messages);
      const i = sent.length ? -1 : old.findIndex((m, k) => m.role === 'user' && !m.photo && m.text.toLowerCase() === value.toLowerCase() && old[k + 1]?.role === 'ai');
      if (i >= 0) write(chat, [...next, { ...old[i + 1], actions: [], cached: true }]);
      else {
        write(chat, history);
        setText(question);
        setPicks(sent);
        toast(e instanceof Error ? e.message : 'AI belum bisa dihubungi.');
      }
    }
    setBusy(false);
  };

  const pick = async (list: FileList | null) => {
    const chosen = Array.from(list ?? []);
    setPlus(false);
    if (!chosen.length) return;
    const next = [...picks];
    let problem = '';
    for (const file of chosen) {
      if (next.length >= MAX_FILES) { problem = `Maksimal ${MAX_FILES} lampiran sekali kirim.`; break; }
      try {
        const added = await attach(file);
        const size = [...next, added].reduce((n, x) => n + (x.image?.data.length ?? 0), 0);
        if (size > 4_000_000) problem = 'Total lampiran terlalu besar. Kirim sebagian dulu.';
        else next.push(added);
      } catch (e) {
        problem = e instanceof Error ? e.message : 'Berkas tidak bisa dibaca.';
      }
    }
    setPicks(next);
    if (problem) toast(problem);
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
  /** Dibacakan hanya bila tombolnya ditekan. */
  const speak = (value: string) => {
    const speech = window.speechSynthesis;
    if (speech.speaking) return speech.cancel();
    const line = new SpeechSynthesisUtterance(value);
    line.lang = mode === 'english' ? 'en-US' : 'id-ID';
    speech.speak(line);
  };
  const star = (value: string) => {
    const { library } = aiPrefs(data);
    if (library.some((x) => x.text === value)) return toast('Sudah ada di Pustaka.');
    saveAi({ library: [{ id: Date.now().toString(36), text: value.slice(0, 2000), at: Date.now() }, ...library].slice(0, 50) });
    toast('Disimpan ke Pustaka.');
  };
  const fresh = () => { setCurrent(newChat()); setDrawer(false); setPicks([]); };
  const manage = (id: string, patch: Partial<Chat> | null) => {
    keep(patch ? chats.map((c) => (c.id === id ? { ...c, ...patch } : c)) : chats.filter((c) => c.id !== id));
    if (id === current.id) setCurrent(patch ? { ...current, ...patch } : newChat());
  };
  const save = (index: number) => {
    const actions = messages[index].actions!;
    if (actions.some((a) => a.time)) void askPermission();
    const count = applyActions(actions);
    write(current, messages.map((m, i) => (i === index ? { ...m, saved: true } : m)));
    toast(count ? `${count} catatan diterapkan.` : actions.some((a) => a.op) ? 'Catatan yang dimaksud tidak ditemukan. Sebutkan namanya persis.' : 'Semua sudah ada sebelumnya.');
  };
  const drop = (index: number, item: number) => write(current, messages.map((m, i) => (i === index ? { ...m, actions: m.actions!.filter((_, k) => k !== item) } : m)));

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
        <button className="round" onClick={() => setDrawer(true)} aria-label="Menu AI"><Menu size={20} /></button>
        <button className="pill" onClick={() => setPanel(!panel)} aria-expanded={panel}>{MODES.find((m) => m.id === mode)!.label}, sisa {left}</button>
        <button className="round" onClick={fresh} aria-label="Obrolan baru"><SquarePen size={20} /></button>
      </header>
      {drawer && <AiDrawer chats={chats} current={current.id} onClose={() => setDrawer(false)} onNew={fresh} onChange={manage}
        onOpen={(id) => { setCurrent(chats.find((c) => c.id === id)!); setDrawer(false); }} onPanel={(next) => { setPage(next); setDrawer(false); }} />}
      {page && <AiSettings panel={page} data={data} onClose={() => setPage(null)} />}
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
            void ask(`Tukar ${EXTRA_CHATS.cost} poin untuk ${EXTRA_CHATS.count} pertanyaan tambahan hari ini?`, { ok: 'Tukar' }).then((ok) => ok && buy('ai-chat', 'Tambahan AI', EXTRA_CHATS.cost));
          }}>Tambah pertanyaan dengan poin</button>
        </section>
      )}
      <div className="chat" aria-live="polite">
        {!messages.length && (
          <div className="gpt-hello">
            <h1>{hint || (data.name ? <>Senang bertemu, <b>{data.name}</b>.</> : `${format(today, { weekday: 'long' })}! Apa rencananya?`)}</h1>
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
            {m.photo && <small>Lampiran terkirim</small>}
            {m.role === 'ai' ? tidy(m.text) : m.text}
            {m.cached && <small>Jawaban tersimpan</small>}
            {m.role === 'ai' && (
              <div className="tools">
                <button onClick={() => void navigator.clipboard.writeText(tidy(m.text)).then(() => toast('Disalin.'))} aria-label="Salin"><Copy size={16} /></button>
                {!!window.speechSynthesis && <button onClick={() => speak(tidy(m.text))} aria-label="Bacakan"><Volume2 size={16} /></button>}
                <button onClick={() => star(m.text)} aria-label="Simpan ke Pustaka"><BookMarked size={16} /></button>
                {i === messages.length - 1 && !busy && messages[i - 1] && !messages[i - 1].photo && <button onClick={() => void send(messages[i - 1].text, messages.slice(0, i - 1))} aria-label="Ulangi jawaban"><RotateCcw size={16} /></button>}
              </div>
            )}
            {!!m.actions?.length && (
              <div className="proposals">
                {m.actions.map((a, k) => (
                  <div key={k}>
                    <span><strong>{a.title}</strong><small>{describe(a)}</small></span>
                    {!m.saved && <button onClick={() => drop(i, k)} aria-label={`Buang ${a.title}`}><X size={16} /></button>}
                  </div>
                ))}
                <button className="primary" disabled={m.saved} onClick={() => save(i)}>{m.saved ? <><Check size={18} /> Tersimpan</> : m.actions.some((a) => a.op) ? `Terapkan ${m.actions.length} perubahan` : `Simpan ${m.actions.length} catatan`}</button>
              </div>
            )}
          </div>
        ))}
        {busy && <div className="bubble ai typing" aria-label="Sedang menjawab"><i /><i /><i /></div>}
        <div ref={end} />
      </div>
      {!user && ready && <a className="card join" href="#/masuk">Masuk untuk bertanya.</a>}
      <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(text); }}>
        {!!picks.length && (
          <div className="attach">
            {picks.map((x, i) => (
              <div key={i}>
                {x.url ? <img src={x.url} alt={`Lampiran ${i + 1}`} /> : <span>{x.name}</span>}
                <button type="button" onClick={() => setPicks(picks.filter((_, k) => k !== i))} aria-label={`Buang ${x.name}`}><X size={14} /></button>
              </div>
            ))}
          </div>
        )}
        {deep && <button type="button" className="deep" onClick={() => setDeep(false)}><Gauge size={14} /> Berpikir lebih keras <X size={13} /></button>}
        {plus && (
          <div className="plus-menu">
            <button type="button" onClick={() => camera.current?.click()}><Camera size={20} /> Kamera</button>
            <button type="button" onClick={() => picker.current?.click()}><Photo size={20} /> Foto</button>
            <button type="button" onClick={() => files.current?.click()}><Paperclip size={20} /> File (PDF atau teks)</button>
            <button type="button" aria-pressed={deep} onClick={() => { setDeep(!deep); setPlus(false); }}><Gauge size={20} /> Berpikir lebih keras</button>
          </div>
        )}
        <button type="button" className="plain" onClick={() => setPlus(!plus)} aria-expanded={plus} aria-label="Lampiran dan pilihan"><Plus size={22} /></button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void pick(e.target.files).then(() => { e.target.value = ''; }); }} />
        <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => { void pick(e.target.files).then(() => { e.target.value = ''; }); }} />
        <input ref={files} type="file" multiple accept="application/pdf,text/plain,text/csv,.txt,.md,.csv" hidden onChange={(e) => { void pick(e.target.files).then(() => { e.target.value = ''; }); }} />
        <input value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder="Tanya apa saja" aria-label="Pertanyaan" />
        {Recognition && <button type="button" className={listening ? 'plain on' : 'plain'} onClick={dictate} disabled={listening} aria-label="Bicara"><Mic size={20} /></button>}
        <button className="send" disabled={busy || (!text.trim() && !picks.length)} aria-label="Kirim"><SendHorizontal size={19} /></button>
      </form>
    </div>
  );
}
