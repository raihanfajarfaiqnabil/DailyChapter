import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Ban, SendHorizontal } from 'lucide-react';
import { ask } from '../components/Dialog';
import { toast } from '../components/Toaster';
import { Avatar } from '../components/PostCard';
import { blockPeer, listChats, openChat, sendDm, type ChatRow, type Dm } from '../lib/dm';
import { loadCloud, useSession } from '../lib/session';
import { getData } from '../lib/store';

/** Nama lawan bicara dari halaman profil, untuk obrolan yang belum ada di kotak masuk. */
export const PEER_NAME = 'dailychapter:dm-nama';

const when = (at: number) => {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

/** Muat sekarang lalu ulangi selama halaman terlihat. */
const usePoll = (run: () => Promise<void>, ms: number, on: boolean, key: string) => {
  const [error, setError] = useState('');
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try { await run(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Gagal memuat.'); }
      }
      if (!stopped) timer = setTimeout(tick, ms);
    };
    void tick();
    return () => { stopped = true; clearTimeout(timer); };
  }, [on, key, ms]);
  return error;
};

export function Pesan({ peer }: { peer?: string }) {
  const { user, ready } = useSession();
  useEffect(() => void loadCloud(), []);
  if (!user) return (
    <div className="page narrow">
      <header className="page-head"><h1>Pesan</h1></header>
      {ready ? <a className="card join" href="#/masuk">Masuk untuk berkirim pesan.</a> : <div className="card skeleton" aria-label="Memuat" />}
    </div>
  );
  return peer ? <Chat key={peer} peer={peer} /> : <Inbox />;
}

function Inbox() {
  const [chats, setChats] = useState<ChatRow[] | null>(null);
  const error = usePoll(async () => setChats((await listChats()).chats), 15_000, true, 'inbox');
  return (
    <div className="page narrow sosmed">
      <header className="sos-head"><a href="#/sosmed" aria-label="Kembali ke Sosmed"><ArrowLeft size={24} /></a><h1>Pesan</h1><span /></header>
      {error && <p className="error" role="alert">{error}</p>}
      {!chats && !error && <div className="card skeleton" aria-label="Memuat" />}
      {chats?.map((c) => (
        <a key={c.peer} className="card dm-row" href={`#/pesan/${c.peer}`} onClick={() => sessionStorage.setItem(PEER_NAME, c.name)}>
          <Avatar name={c.name} />
          <span><strong>{c.name}</strong><small>{c.last}</small></span>
          <span className="meta"><small>{when(c.at)}</small>{!!c.unread && <b aria-label={`${c.unread} belum dibaca`}>{c.unread}</b>}</span>
        </a>
      ))}
      {chats && !chats.length && <p className="muted empty">Belum ada pesan. Buka profil seseorang di Sosmed lalu ketuk Kirim pesan.</p>}
    </div>
  );
}

function Chat({ peer }: { peer: string }) {
  const [messages, setMessages] = useState<Dm[] | null>(null);
  const [name, setName] = useState(() => sessionStorage.getItem(PEER_NAME) || 'Pengguna');
  const [blocked, setBlocked] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const error = usePoll(async () => {
    const chat = await openChat(peer);
    setMessages(chat.messages);
    setBlocked(chat.blocked);
    if (chat.name) setName(chat.name);
  }, 5_000, true, peer);
  const count = messages?.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [count]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      const { message } = await sendDm(peer, value, getData().name || 'Pengguna', name);
      setMessages((list) => [...(list ?? []).filter((m) => m.id !== message.id), message]);
      setText('');
    } catch (x) {
      toast(x instanceof Error ? x.message : 'Pesan gagal dikirim.');
    }
    setBusy(false);
  };
  const toggle = async () => {
    if (!blocked && !(await ask(`Blokir ${name}? Dia tidak bisa mengirim pesan kepadamu.`, { ok: 'Blokir', danger: true }))) return;
    try {
      setBlocked((await blockPeer(peer, !blocked)).blocked);
      toast(blocked ? 'Blokir dibuka.' : 'Pengguna diblokir.');
    } catch {
      toast('Belum berhasil. Coba lagi.');
    }
  };

  return (
    <div className="page narrow sosmed dm">
      <header className="sos-head">
        <a href="#/pesan" aria-label="Kembali ke kotak masuk"><ArrowLeft size={24} /></a>
        <h1><a href={`#/orang/${peer}`}>{name}</a></h1>
        <button onClick={() => void toggle()} aria-pressed={blocked} aria-label={blocked ? 'Buka blokir' : 'Blokir pengguna'}><Ban size={22} /></button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!messages && !error && <div className="card skeleton" aria-label="Memuat" />}
      {messages && !messages.length && <p className="muted empty">Sapa {name}. Jaga sopan santun, dan jangan kirim kata sandi atau nomor rekening.</p>}
      <div className="chat" aria-live="polite">
        {messages?.map((m) => <div key={m.id} className={`bubble ${m.mine ? 'user' : 'ai'}`}>{m.text}<small>{when(m.at)}</small></div>)}
        <div ref={end} />
      </div>
      {blocked ? <p className="muted empty">Kamu memblokir pengguna ini.</p> : (
        <form className="ask" onSubmit={send}>
          <input value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} placeholder="Tulis pesan" aria-label="Pesan" />
          <button className="send" disabled={busy || !text.trim()} aria-label="Kirim"><SendHorizontal size={19} /></button>
        </form>
      )}
    </div>
  );
}
