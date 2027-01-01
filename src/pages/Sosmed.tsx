import { isNative } from '../lib/native';
import { PEER_NAME } from './Pesan';
import { ask } from '../components/Dialog';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Bookmark, Heart, Menu, Plus, RefreshCw, Search, X, MessageCircle, Repeat2 } from 'lucide-react';
import { Composer } from '../components/Composer';
import { ago, Avatar, PostCard, type Run } from '../components/PostCard';
import { toast } from '../components/Toaster';
import { arrange, CATEGORIES, episodes, popular, search } from '../lib/feed';
import { getData, toggleSocial, useData } from '../lib/store';
import { loadCloud, useSession } from '../lib/session';
import type { Feed, Post } from '../lib/social';

const HIDDEN = 'dailychapter:sembunyi';

/** Video layar penuh, geser ke atas untuk berikutnya. */
function Reels({ posts }: { posts: Post[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
      const video = e.target as HTMLVideoElement;
      if (e.intersectionRatio > 0.6) void video.play().catch(() => {});
      else video.pause();
    }), { root: root.current, threshold: [0, 0.6, 1] });
    root.current?.querySelectorAll('video').forEach((v) => observer.observe(v));
    return () => observer.disconnect();
  }, [posts]);
  if (!posts.length) return <p className="muted empty">Belum ada video di kategori ini.</p>;
  return (
    <div className="reels" ref={root}>
      {posts.map((p) => (
        <figure key={p.id}>
          <video src={p.media} loop muted playsInline preload="metadata" onClick={(e) => (e.currentTarget.muted = !e.currentTarget.muted)} />
          <figcaption><strong>{p.name}</strong> {p.caption}<small>Ketuk video untuk suara</small></figcaption>
        </figure>
      ))}
    </div>
  );
}

type Tab = 'all' | 'follow' | 'video' | 'liked' | 'saved';
const TABS: Record<Tab, string> = { all: 'Untuk Anda', follow: 'Mengikuti', video: 'Video', liked: 'Disukai', saved: 'Tersimpan' };

export function Sosmed({ author, post, topic }: { author?: string; post?: string; topic?: string }) {
  const { user, ready } = useSession();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState(false);
  const category = topic ?? '';
  const [sort, setSort] = useState<'popular' | 'new'>('popular');
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [open, setOpen] = useState<string | null>(post ?? null);
  const [reply, setReply] = useState('');
  const data = useData();
  const social = data.social;
  const [series, setSeries] = useState<{ uid: string; name: string } | null>(null);
  const [writing, setWriting] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'));

  const load = useCallback(async () => {
    setError(false);
    try {
      await loadCloud();
      setFeed(await (await import('../lib/social')).loadFeed(post));
    } catch {
      setError(true);
    }
  }, [post]);
  useEffect(() => void load(), [load, ready, user?.uid]);
  useEffect(() => { setSeries(null); setOpen(post ?? null); }, [author, post]);
  useEffect(() => { window.scrollTo(0, 0); }, [open, tab]);

  const me = user?.uid ?? null;
  const all = feed?.posts ?? [];
  const pool = author ? all.filter((p) => p.uid === author)
    : tab === 'follow' ? all.filter((p) => social?.follow.includes(p.uid))
      : tab === 'saved' ? all.filter((p) => social?.saved.includes(p.id))
        : tab === 'liked' ? all.filter((p) => me && feed?.likes[p.id]?.[me]) : all;
  const list = series ? episodes(all, series.uid, series.name) : arrange(author ? pool : search(pool, query ?? ''), author ? '' : category, author ? [] : hidden, Date.now());
  const byId = new Map(all.map((p) => [p.id, p]));
  const opened = open ? byId.get(open) : undefined;
  const repostsOf = (id: string) => all.filter((p) => p.repost === id);
  // Unggahan ulang menampilkan aslinya; tiap unggahan cukup sekali.
  const seen = new Set<string>();
  const shown = list.flatMap((entry) => {
    const original = entry.repost ? byId.get(entry.repost) : entry;
    if (!original || original.repost || seen.has(original.id) || (!author && hidden.includes(original.uid))) return [];
    seen.add(original.id);
    return [{ entry, original }];
  });
  const profile = author ? feed?.profiles[author] : undefined;
  const authorName = profile?.name || all.find((p) => p.uid === author)?.name || 'Pengguna';
  const following = !!author && !!social?.follow.includes(author);
  const video = tab === 'video' && !author && !series;

  const run: Run = async (action, done) => {
    if (!me) return void (location.hash = '#/masuk');
    try {
      await action(await import('../lib/social'));
      if (done) toast(done);
      await load();
    } catch {
      toast('Belum berhasil. Periksa koneksi.');
    }
  };
  const hide = (uid: string) => {
    const next = [...hidden, uid];
    localStorage.setItem(HIDDEN, JSON.stringify(next));
    setHidden(next);
    setOpen(null);
  };
  const pick = (next: Tab) => { setTab(next); setSeries(null); setDrawer(false); if (topic) location.hash = '#/sosmed'; };
  const visit = (name: string) => { setDrawer(false); location.hash = `#/komunitas/${name}`; };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = reply.trim();
    if (!value || !open) return;
    setReply('');
    void run((s) => s.addComment(open, getData().name || 'Tanpa nama', value));
  };
  const card = (p: Post) => (
    <PostCard key={p.id} post={p} me={me} profile={feed!.profiles[p.uid]} likes={feed!.likes[p.id] ?? {}} replies={feed!.comments[p.id]?.length ?? 0}
      saved={!!social?.saved.includes(p.id)} following={!!social?.follow.includes(p.uid)} run={run} onHide={hide}
      reposts={repostsOf(p.id).length} reposted={repostsOf(p.id).find((r) => r.uid === me)?.id}
      onOpen={() => setOpen(p.id)} onSeries={() => { setOpen(null); setSeries({ uid: p.uid, name: p.series! }); }} />
  );

  const heat = (id: string) => Object.keys(feed?.likes[id] ?? {}).length + 2 * (feed?.comments[id]?.length ?? 0) + 2 * repostsOf(id).length;
  const items = topic && !series && sort === 'popular'
    ? popular(shown.map((x) => x.original), heat).map((original) => ({ entry: original, original }))
    : shown;
  const members = Object.keys(feed?.members[category] ?? {});
  const joined = !!me && members.includes(me);

  if (opened && feed) {
    const comments = feed.comments[opened.id] ?? [];
    const name = feed.profiles[opened.uid]?.name || opened.name;
    return (
      <div className="page narrow sosmed">
        <header className="sos-head"><button onClick={() => (post ? (location.hash = '#/sosmed') : setOpen(null))} aria-label="Kembali"><ArrowLeft size={24} /></button><h1>Utas</h1><span /></header>
        {post && !isNative && /Android/.test(navigator.userAgent) && <a className="secondary open-app" href={`dailychapter://post/${opened.id}`}>Buka di aplikasi</a>}
        {card(opened)}
        {comments.map((c) => (
          <article className="thread reply" key={c.id}>
            <div className="who"><Avatar name={c.name || '?'} photo={feed.profiles[c.uid]?.photo} /></div>
            <div className="body">
              <header>
                <span><strong>{c.name}</strong> <small>{ago(c.at)}</small> {c.uid === opened.uid && <b className="maker">Pembuat</b>}</span>
                {(c.uid === me || opened.uid === me) && <button onClick={() => void ask('Hapus balasan ini?', { ok: 'Hapus', danger: true }).then((ok) => void (ok && run((s) => s.deleteComment(opened.id, c.id))))} aria-label="Hapus balasan"><X size={16} /></button>}
              </header>
              <p className="caption">{c.text}</p>
              {c.uid !== me && <button className="answer" onClick={() => { setReply(`@${c.name} `); document.getElementById('balas')?.focus(); }}>Balas</button>}
            </div>
          </article>
        ))}
        {!comments.length && <p className="muted empty">Belum ada balasan.</p>}
        <form className="ask reply-bar" onSubmit={send}>
          <input id="balas" value={reply} maxLength={500} onChange={(e) => setReply(e.target.value)} placeholder={`Balas ke ${name}`} aria-label="Tulis balasan" />
          <button className="send" disabled={!reply.trim()}>Kirim</button>
        </form>
      </div>
    );
  }

  if (post && open === post) return (
    <div className="page narrow sosmed">
      <header className="sos-head"><a href="#/sosmed" aria-label="Kembali"><ArrowLeft size={24} /></a><h1>Utas</h1><span /></header>
      {feed ? <p className="muted empty">Unggahan ini sudah tidak ada.</p> : error ? <p className="error" role="alert">Belum bisa dimuat. Periksa koneksi.</p> : <div className="card skeleton" aria-label="Memuat" />}
    </div>
  );

  return (
    <div className="page narrow sosmed">
      {topic && !series ? (
        <header className="topic-head">
          <a href="#/sosmed" aria-label="Kembali ke Sosmed"><ArrowLeft size={24} /></a>
          <span><h1>{topic}</h1><small>Komunitas</small></span>
          <button className={joined ? 'on' : ''} aria-pressed={joined} disabled={!feed}
            onClick={() => void run((s) => s.joinCommunity(topic, !joined), joined ? `Keluar dari ${topic}.` : `Bergabung di ${topic}.`)}>
            {joined ? 'Bergabung' : 'Gabung'}
          </button>
        </header>
      ) : (
      <header className="sos-head">
        {author || series
          ? <button onClick={() => (series ? setSeries(null) : history.back())} aria-label="Kembali"><ArrowLeft size={24} /></button>
          : <button onClick={() => setDrawer(true)} aria-label="Menu Sosmed"><Menu size={24} /></button>}
        <h1>{author ? 'Profil' : series ? series.name : tab === 'all' ? 'Sosmed' : TABS[tab]}</h1>
        {author || series
          ? <button onClick={() => void load()} aria-label="Muat ulang"><RefreshCw size={22} /></button>
          : <span className="sos-actions">
              <button onClick={() => setQuery(query === null ? '' : null)} aria-label="Cari"><Search size={23} /></button>
              <a href="#/pesan" aria-label="Pesan"><MessageCircle size={23} /></a>
            </span>}
      </header>
      )}

      {topic && !series && feed && (
        <div className="topic-members">
          <span className="faces">{members.slice(0, 3).map((uid) => <Avatar key={uid} name={feed.profiles[uid]?.name || '?'} photo={feed.profiles[uid]?.photo} />)}</span>
          <p><strong>{members.length} anggota</strong> · {shown.length} unggahan</p>
        </div>
      )}

      {drawer && (
        <div className="drawer" onClick={() => setDrawer(false)}>
          <nav onClick={(e) => e.stopPropagation()} aria-label="Menu Sosmed">
            <h2>Kabar</h2>
            <div className="tiles">
              <button onClick={() => pick('liked')} aria-label="Disukai"><Heart size={22} /></button>
              <button onClick={() => pick('saved')} aria-label="Tersimpan"><Bookmark size={22} /></button>
            </div>
            <div className="list">
              {(['all', 'follow', 'video'] as const).map((t) => <button key={t} aria-current={tab === t && !topic} onClick={() => pick(t)}>{TABS[t]}</button>)}
              {CATEGORIES.map((c) => <button key={c} aria-current={category === c} onClick={() => visit(c)}>{c}</button>)}
            </div>
            <button className="link" onClick={() => { setDrawer(false); void load(); }}>Muat ulang</button>
          </nav>
        </div>
      )}

      {author && (
        <section className="person">
          <div className="cover">{profile?.cover && <img src={profile.cover} alt="" />}</div>
          <Avatar name={authorName} photo={profile?.photo} />
          <h2>{authorName}</h2>
          {profile?.bio && <p>{profile.bio}</p>}
          <p className="muted">{all.filter((p) => p.uid === author && !p.repost).length} unggahan</p>
          {author !== me && <button className={following ? 'follow on' : 'primary follow'} aria-pressed={following} onClick={() => toggleSocial('follow', author)}>{following ? 'Mengikuti' : 'Ikuti'}</button>}
          {author !== me && <a className="secondary follow" href={me ? `#/pesan/${author}` : '#/masuk'} onClick={() => sessionStorage.setItem(PEER_NAME, authorName)}><MessageCircle size={18} /> Kirim pesan</a>}
        </section>
      )}

      {query !== null && !author && !series && (
        <label className="find"><Search size={18} /><input type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari unggahan atau nama" aria-label="Cari" /></label>
      )}
      {!author && !series && !video && query === null && (
        <button className="starter" onClick={() => (me ? setWriting(true) : (location.hash = '#/masuk'))}>
          <Avatar name={data.name || '?'} photo={data.profile?.photo} />
          <span><strong>{data.name || 'Tanpa nama'}</strong><small>{!me ? 'Masuk untuk mengunggah, menyukai, dan membalas' : topic ? `Posting ke ${topic}...` : 'Apa yang baru?'}</small></span>
        </button>
      )}
      {topic && !series && (
        <select className="topic-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Urutan unggahan">
          <option value="popular">Postingan terpopuler</option>
          <option value="new">Postingan terbaru</option>
        </select>
      )}
      {error && <p className="error" role="alert">Sosmed belum bisa dimuat. Periksa koneksi lalu muat ulang.</p>}
      {!feed && !error && <div className="card skeleton" aria-label="Memuat" />}

      {feed && (video ? <Reels posts={list.filter((p) => p.kind === 'video')} /> : (
        <>
          {items.map(({ entry, original }) => (
            <div key={entry.id}>
              {entry.repost && <p className="repost-by"><Repeat2 size={15} /> {entry.uid === me ? 'Kamu' : feed.profiles[entry.uid]?.name || entry.name} memposting ulang</p>}
              {card(original)}
            </div>
          ))}
          {!items.length && <p className="muted empty">{query && !author ? 'Tidak ada yang cocok dengan pencarian.'
            : !author && tab === 'follow' ? 'Belum ada unggahan dari akun yang kamu ikuti. Ketuk tanda + di foto seseorang.'
              : !author && tab === 'saved' ? 'Belum ada yang disimpan. Ketuk ikon pembatas buku pada unggahan.'
                : !author && tab === 'liked' ? 'Belum ada yang kamu sukai.'
                  : 'Belum ada unggahan di sini. Jadilah yang pertama.'}</p>}
        </>
      ))}

      {user && !author && <button className="fab" onClick={() => setWriting(true)} aria-label="Utas baru"><Plus size={28} /></button>}
      {writing && <Composer category={category} onClose={() => setWriting(false)} onDone={() => { setWriting(false); void load(); }} />}
    </div>
  );
}
