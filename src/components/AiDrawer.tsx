import { ask, askText } from './Dialog';
import { useState } from 'react';
import { Archive, BookMarked, Brain, MoreHorizontal, Search, SlidersHorizontal, SquarePen } from 'lucide-react';
import { listChats, titleOf, type Chat } from '../lib/chats';

export type Panel = 'persona' | 'memory' | 'library';

interface Props {
  chats: Chat[];
  current: string;
  onOpen: (id: string) => void;
  onNew: () => void;
  onChange: (id: string, patch: Partial<Chat> | null) => void;
  onPanel: (panel: Panel) => void;
  onClose: () => void;
}

export function AiDrawer({ chats, current, onOpen, onNew, onChange, onPanel, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState('');
  const [archived, setArchived] = useState(false);
  const list = listChats(chats, query, archived);

  const row = (c: Chat) => (
    <div key={c.id} className="chat-row">
      <div>
        <button aria-current={c.id === current} onClick={() => onOpen(c.id)}>{titleOf(c)}</button>
        <button onClick={() => setMenu(menu === c.id ? '' : c.id)} aria-expanded={menu === c.id} aria-label={`Kelola ${titleOf(c)}`}><MoreHorizontal size={18} /></button>
      </div>
      {menu === c.id && (
        <div className="post-menu">
          <button onClick={() => { onChange(c.id, { pinned: !c.pinned }); setMenu(''); }}>{c.pinned ? 'Lepas sematan' : 'Sematkan'}</button>
          <button onClick={() => { setMenu(''); void askText('Nama obrolan', titleOf(c)).then((v) => v?.trim() && onChange(c.id, { title: v.trim().slice(0, 60) })); }}>Ganti nama</button>
          <button onClick={() => { onChange(c.id, { archived: !c.archived }); setMenu(''); }}>{c.archived ? 'Keluarkan dari arsip' : 'Arsipkan'}</button>
          <button className="danger" onClick={() => void ask('Hapus obrolan ini dari HP?', { ok: 'Hapus', danger: true }).then((ok) => ok && onChange(c.id, null))}>Hapus</button>
        </div>
      )}
    </div>
  );
  const pinned = list.filter((c) => c.pinned);

  return (
    <div className="drawer" onClick={onClose}>
      <nav onClick={(e) => e.stopPropagation()} aria-label="Menu AI">
        <h2>DailyChapter AI</h2>
        <label className="find"><Search size={18} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari obrolan" aria-label="Cari obrolan" /></label>
        <div className="ai-links">
          <button onClick={onNew}><SquarePen size={20} /> Obrolan baru</button>
          <button onClick={() => onPanel('library')}><BookMarked size={20} /> Pustaka</button>
          <button onClick={() => onPanel('persona')}><SlidersHorizontal size={20} /> Kepribadian</button>
          <button onClick={() => onPanel('memory')}><Brain size={20} /> Memori</button>
          <button onClick={() => setArchived(!archived)} aria-pressed={archived}><Archive size={20} /> {archived ? 'Kembali ke obrolan' : 'Arsip'}</button>
        </div>
        {!!pinned.length && <><h3>Disematkan</h3>{pinned.map(row)}</>}
        <h3>{archived ? 'Diarsipkan' : 'Obrolan'}</h3>
        {list.filter((c) => !c.pinned).map(row)}
        {!list.length && <p className="muted">{query ? 'Tidak ditemukan.' : 'Belum ada obrolan.'}</p>}
      </nav>
    </div>
  );
}
