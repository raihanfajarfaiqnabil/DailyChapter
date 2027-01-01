import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, RefreshCw, Search } from 'lucide-react';
import { Composer } from '../components/Composer';
import { Avatar, PostCard } from '../components/PostCard';
import { arrange, CATEGORIES, episodes, search } from '../lib/feed';
import { toggleSocial, useData } from '../lib/store';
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

export function Sosmed({ author }: { author?: string }) {
  const { user, ready } = useSession();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState('');
  const [tab, setTab] = useState<'all' | 'follow' | 'saved' | 'video'>('all');
  const [query, setQuery] = useState('');
  const social = useData().social;
  const video = tab === 'video';
  const [series, setSeries] = useState<{ uid: string; name: string } | null>(null);
  const [writing, setWriting] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'));

  const load = useCallback(async () => {
    setError(false);
    try {
      await loadCloud();
      setFeed(await (await import('../lib/social')).loadFeed());
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => void load(), [load, ready, user?.uid]);
  useEffect(() => setSeries(null), [author]);

  const me = user?.uid ?? null;
  const all = feed?.posts ?? [];
  const pool = author ? all.filter((p) => p.uid === author)
    : tab === 'follow' ? all.filter((p) => social?.follow.includes(p.uid))
      : tab === 'saved' ? all.filter((p) => social?.saved.includes(p.id)) : all;
  const list = series ? episodes(all, series.uid, series.name) : arrange(author ? pool : search(pool, query), author ? '' : category, author ? [] : hidden, Date.now());
  const following = !!author && !!social?.follow.includes(author);
  const profile = author ? feed?.profiles[author] : undefined;
  const authorName = profile?.name || all.find((p) => p.uid === author)?.name || 'Pengguna';
  const hide = (uid: string) => {
    const next = [...hidden, uid];
    localStorage.setItem(HIDDEN, JSON.stringify(next));
    setHidden(next);
  };

  return (
    <div className="page narrow sosmed">
      <header className="page-head">
        <h1>{author ? 'Profil' : 'Sosmed'}</h1>
        <button className="icon-btn" onClick={() => void load()} aria-label="Muat ulang"><RefreshCw size={20} /></button>
      </header>

      {author ? (
        <section className="card person">
          <div className="cover">{profile?.cover && <img src={profile.cover} alt="" />}</div>
          <Avatar name={authorName} photo={profile?.photo} />
          <h2>{authorName}</h2>
          {profile?.bio && <p>{profile.bio}</p>}
          <p className="muted">{all.filter((p) => p.uid === author).length} unggahan</p>
          {author !== me && <button className={following ? 'follow on' : 'primary follow'} aria-pressed={following} onClick={() => toggleSocial('follow', author)}>{following ? 'Mengikuti' : 'Ikuti'}</button>}
        </section>
      ) : !series && (
        <>
          <label className="find"><Search size={18} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari unggahan atau nama" aria-label="Cari" /></label>
          <div className="segmented" role="group" aria-label="Tampilan">
            {([['all', 'Untukmu'], ['follow', 'Mengikuti'], ['saved', 'Tersimpan'], ['video', 'Video']] as const).map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Kategori">
            {['', ...CATEGORIES].map((c) => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c || 'Semua'}</button>)}
          </div>
        </>
      )}

      {series && <button className="link back" onClick={() => setSeries(null)}><ArrowLeft size={18} /> Kembali. Seri: {series.name}</button>}
      {!user && ready && <a className="card join" href="#/masuk">Masuk untuk mengunggah, menyukai, dan berkomentar.</a>}
      {error && <p className="error" role="alert">Sosmed belum bisa dimuat. Periksa koneksi lalu ketuk muat ulang.</p>}
      {!feed && !error && <div className="card skeleton" aria-label="Memuat" />}

      {feed && (video && !author && !series ? <Reels posts={list.filter((p) => p.kind === 'video')} /> : (
        <>
          {list.map((p) => (
            <PostCard key={p.id} post={p} me={me} profile={feed.profiles[p.uid]} likes={feed.likes[p.id] ?? {}} comments={feed.comments[p.id] ?? []}
              saved={!!social?.saved.includes(p.id)} onSeries={() => setSeries({ uid: p.uid, name: p.series! })} onChange={() => void load()} onHide={hide} />
          ))}
          {!list.length && <p className="muted empty">{query && !author ? 'Tidak ada yang cocok dengan pencarian.'
            : !author && tab === 'follow' ? 'Belum ada unggahan dari akun yang kamu ikuti. Buka profil seseorang lalu ketuk Ikuti.'
              : !author && tab === 'saved' ? 'Belum ada yang disimpan. Ketuk ikon pembatas buku pada unggahan.'
                : 'Belum ada unggahan di sini. Jadilah yang pertama.'}</p>}
        </>
      ))}

      {user && !author && <button className="fab" onClick={() => setWriting(true)}><Plus size={22} /> Unggah</button>}
      {writing && <Composer category={category} onClose={() => setWriting(false)} onDone={() => { setWriting(false); void load(); }} />}
    </div>
  );
}
