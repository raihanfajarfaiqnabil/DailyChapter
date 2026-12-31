import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SendHorizontal, Sparkles, Trash2 } from 'lucide-react';
import { toast } from '../components/Toaster';
import type { Message } from '../lib/chat';
import { toKey } from '../lib/date';
import { chatQuota, EXTRA_CHATS } from '../lib/quota';
import { balance } from '../lib/rewards';
import { loadCloud, useSession } from '../lib/session';
import { buy } from '../lib/store';
import type { Data } from '../lib/types';

const CHAT = 'dailychapter:ai';
const USED = 'dailychapter:ai-pakai';
const AGREE = 'dailychapter:ai-setuju';
const IDEAS = ['Buatkan jadwal pagi yang realistis', 'Latih aku percakapan bahasa Inggris', 'Cara konsisten membangun kebiasaan', 'Semangati aku hari ini'];

const read = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
};

export function Ai({ data }: { data: Data }) {
  const { user, ready } = useSession();
  const [agreed, setAgreed] = useState(() => localStorage.getItem(AGREE) === '1');
  const [messages, setMessages] = useState<Message[]>(() => read(CHAT, []));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const today = toKey(new Date());
  const [used, setUsed] = useState(() => { const u = read(USED, { day: '', n: 0 }); return u.day === toKey(new Date()) ? u.n : 0; });
  const left = Math.max(0, chatQuota(data, today) - used);

  useEffect(() => void loadCloud(), []);
  useEffect(() => {
    localStorage.setItem(CHAT, JSON.stringify(messages.slice(-40)));
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, busy]);

  const send = async (question: string) => {
    const value = question.trim();
    if (!value || busy) return;
    if (!user) return void (location.hash = '#/masuk');
    if (!left) return toast('Jatah hari ini habis. Tukar poin untuk menambah.');
    const next: Message[] = [...messages, { role: 'user', text: value }];
    setMessages(next);
    setText('');
    setBusy(true);
    try {
      const answer = await (await import('../lib/chat')).askAi(next);
      setMessages([...next, answer]);
      setUsed(used + 1);
      localStorage.setItem(USED, JSON.stringify({ day: today, n: used + 1 }));
    } catch (e) {
      // Cadangan di HP: pertanyaan yang sama pernah dijawab.
      const i = messages.findIndex((m, k) => m.role === 'user' && m.text.toLowerCase() === value.toLowerCase() && messages[k + 1]?.role === 'ai');
      if (i >= 0) setMessages([...next, { ...messages[i + 1], cached: true }]);
      else {
        setMessages(messages);
        setText(value);
        toast(e instanceof Error ? e.message : 'AI belum bisa dihubungi.');
      }
    }
    setBusy(false);
  };

  if (!agreed) return (
    <div className="page narrow">
      <header className="page-head"><h1>DailyChapter AI</h1></header>
      <section className="card ai-intro">
        <Sparkles size={40} />
        <p>Teman tanya untuk kebiasaan, belajar, dan motivasi.</p>
        <p>Sebelum mulai: pertanyaan dan jawaban <strong>disimpan</strong> oleh DailyChapter dan bisa dibaca pemilik aplikasi untuk melatih dan memperbaiki AI. Pertanyaan juga dikirim ke Google Gemini. Jangan tulis kata sandi, nomor rekening, atau rahasia pribadi.</p>
        <button className="primary" onClick={() => { localStorage.setItem(AGREE, '1'); setAgreed(true); }}>Setuju dan mulai</button>
        <a className="link" href="#/privasi">Baca Syarat & privasi</a>
      </section>
    </div>
  );

  return (
    <div className="page narrow ai">
      <header className="page-head">
        <h1>DailyChapter AI</h1>
        {messages.length > 0 && <button className="icon-btn" aria-label="Hapus percakapan di HP" onClick={() => confirm('Hapus percakapan dari HP ini?') && setMessages([])}><Trash2 size={20} /></button>}
      </header>
      <p className="muted quota">Sisa {left} pertanyaan hari ini.
        <button className="link" onClick={() => {
          if (balance(data) < EXTRA_CHATS.cost) return toast(`Perlu ${EXTRA_CHATS.cost} poin.`);
          if (confirm(`Tukar ${EXTRA_CHATS.cost} poin untuk ${EXTRA_CHATS.count} pertanyaan tambahan hari ini?`)) buy('ai-chat', 'Tambahan AI', EXTRA_CHATS.cost);
        }}>Tambah dengan poin</button>
      </p>
      <div className="chat" aria-live="polite">
        {!messages.length && <div className="ideas">{IDEAS.map((i) => <button key={i} onClick={() => void send(i)}>{i}</button>)}</div>}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text.replace(/\*\*(.+?)\*\*/g, '$1')}
            {m.cached && <small>Jawaban tersimpan</small>}
          </div>
        ))}
        {busy && <div className="bubble ai typing" aria-label="Sedang menjawab"><i /><i /><i /></div>}
        <div ref={end} />
      </div>
      {!user && ready && <a className="card join" href="#/masuk">Masuk untuk bertanya.</a>}
      <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(text); }}>
        <input value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder="Tanya apa saja" aria-label="Pertanyaan" />
        <button className="primary" disabled={busy || !text.trim()} aria-label="Kirim"><SendHorizontal size={20} /></button>
      </form>
    </div>
  );
}
