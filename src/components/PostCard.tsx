import { ask } from './Dialog';
import { useState } from 'react';
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Music, Plus, Repeat2, Send } from 'lucide-react';
import { Share } from '@capacitor/share';
import { isNative } from '../lib/native';
import { postLink } from '../lib/links';
import { balance } from '../lib/rewards';
import { BOOST } from '../lib/quota';
import { buy, getData, toggleSocial } from '../lib/store';
import type { Post, Profile } from '../lib/social';
import { toast } from './Toaster';

export const ago = (at: number) => {
  const m = Math.max(0, Math.round((Date.now() - at) / 60_000));
  return m < 1 ? 'baru saja' : m < 60 ? `${m} menit` : m < 1440 ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / 1440)} hari`;
};

export const Avatar = ({ name, photo }: { name: string; photo?: string }) =>
  photo ? <img className="pfp" src={photo} alt="" loading="lazy" /> : <span className="pfp" aria-hidden="true">{(name[0] ?? '?').toUpperCase()}</span>;

export const Media = ({ post }: { post: Post }) => (
  <>
    {post.music && <div className="music"><Music size={15} /><audio controls preload="none" src={post.music} /></div>}
    {post.kind === 'image' && <img className="post-media" src={post.media} alt={post.caption.slice(0, 80) || 'Foto unggahan'} loading="lazy" />}
    {post.kind === 'video' && <video className="post-media" src={post.media} controls playsInline preload="metadata" />}
    {post.kind === 'audio' && <audio controls preload="none" src={post.media} />}
  </>
);

export type Run = (action: (s: typeof import('../lib/social')) => Promise<unknown>, done?: string) => Promise<void>;

interface Props {
  post: Post;
  me: string | null;
  profile?: Profile;
  likes: Record<string, boolean>;
  replies: number;
  saved: boolean;
  following: boolean;
  run: Run;
  onOpen: () => void;
  onSeries: () => void;
  onHide: (uid: string) => void;
  reposts: number;
  /** Id unggahan ulang milikku, bila ada. */
  reposted?: string;
}

export function PostCard({ post, me, profile, likes, replies, saved, following, run, onOpen, onSeries, onHide, reposts, reposted }: Props) {
  const [menu, setMenu] = useState(false);
  const [liked, setLiked] = useState(!!(me && likes[me]));
  const mine = me === post.uid;
  const count = Object.keys(likes).filter((u) => u !== me).length + (liked ? 1 : 0);
  const name = profile?.name || post.name;

  const like = async () => {
    if (!me) return void (location.hash = '#/masuk');
    setLiked(!liked);
    navigator.vibrate?.(15);
    await (await import('../lib/social')).setLike(post.id, !liked).catch(() => setLiked(liked));
  };
  const boost = async () => {
    if (balance(getData()) < BOOST.cost) return toast(`Perlu ${BOOST.cost} poin untuk promosi.`);
    if (!(await ask(`Tukar ${BOOST.cost} poin agar unggahan ini tampil paling atas selama ${BOOST.hours} jam?`, { ok: 'Tukar' }))) return;
    void run(async (s) => {
      await s.boostPost(post.id, Date.now() + BOOST.hours * 3_600_000);
      buy('boost', 'Promosi unggahan', BOOST.cost);
    }, 'Unggahan dipromosikan.');
  };
  const share = async () => {
    const url = postLink(post.id);
    const text = `${name} di DailyChapter: ${post.caption.slice(0, 120)}`.trim();
    try {
      if (isNative) await Share.share({ text, url });
      else if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Tautan unggahan disalin.');
      }
    } catch { /* dibatalkan */ }
  };
  const repost = () => {
    if (reposted) return void run((s) => s.deletePost(reposted), 'Unggahan ulang dibatalkan.');
    void run((s) => s.repostPost(post, getData().name || 'Tanpa nama'), 'Diposting ulang ke profilmu.');
  };

  return (
    <article className="thread">
      <div className="who">
        <a href={`#/orang/${post.uid}`} aria-label={`Profil ${name}`}><Avatar name={name} photo={profile?.photo || post.photo} /></a>
        {!mine && !following && <button onClick={() => toggleSocial('follow', post.uid)} aria-label={`Ikuti ${name}`}><Plus size={13} strokeWidth={3} /></button>}
      </div>
      <div className="body">
        <header>
          <span><a href={`#/orang/${post.uid}`}><strong>{name}</strong></a> <em>› {(post.boostUntil ?? 0) > Date.now() ? 'Dipromosikan' : <a href={`#/komunitas/${post.category}`}>{post.category}</a>}</em> <small>{ago(post.at)}</small></span>
          <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Lainnya"><MoreHorizontal size={20} /></button>
        </header>
        {menu && (
          <div className="post-menu">
            {mine ? (
              <>
                <button onClick={boost}>Promosikan ({BOOST.cost} poin)</button>
                <button className="danger" onClick={() => void ask('Hapus unggahan ini?', { ok: 'Hapus', danger: true }).then((ok) => void (ok && run((s) => s.deletePost(post.id), 'Dihapus.')))}>Hapus</button>
              </>
            ) : (
              <>
                <button onClick={() => void ask('Sembunyikan semua unggahan dari akun ini di HP-mu?', { ok: 'Sembunyikan' }).then((ok) => ok && onHide(post.uid))}>Sembunyikan akun</button>
                <button className="danger" onClick={() => void ask('Laporkan unggahan ini sebagai tidak pantas?', { ok: 'Laporkan', danger: true }).then((ok) => void (ok && run((s) => s.report(post.id), 'Terima kasih, sudah dilaporkan.')))}>Laporkan</button>
              </>
            )}
          </div>
        )}
        {post.series && <button className="series" onClick={onSeries}>{post.series}{post.episode ? `, episode ${post.episode}` : ''}</button>}
        {post.caption && <p className="caption" onClick={onOpen}>{post.caption}</p>}
        <Media post={post} />
        <footer>
          <button className={liked ? 'liked' : ''} onClick={() => void like()} aria-pressed={liked} aria-label="Suka"><Heart size={20} key={String(liked)} />{count || ''}</button>
          <button onClick={onOpen} aria-label="Komentar"><MessageCircle size={20} />{replies || ''}</button>
          <button className={reposted ? 'reposted' : ''} onClick={repost} aria-pressed={!!reposted} aria-label="Posting ulang"><Repeat2 size={21} />{reposts || ''}</button>
          <button onClick={() => void share()} aria-label="Bagikan"><Send size={19} /></button>
          <button onClick={() => toggleSocial('saved', post.id)} aria-pressed={saved} aria-label="Simpan"><Bookmark size={20} fill={saved ? 'currentColor' : 'none'} /></button>
        </footer>
      </div>
    </article>
  );
}
