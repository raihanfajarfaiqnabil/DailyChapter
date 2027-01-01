import { useState, type FormEvent } from 'react';
import { Bookmark, EyeOff, Flag, Heart, MessageCircle, Music, Rocket, Share2, Trash2 } from 'lucide-react';
import { Share } from '@capacitor/share';
import { isNative } from '../lib/native';
import { balance } from '../lib/rewards';
import { BOOST } from '../lib/quota';
import { buy, getData, toggleSocial } from '../lib/store';
import type { Comment, Post, Profile } from '../lib/social';
import { toast } from './Toaster';

export const ago = (at: number) => {
  const m = Math.max(0, Math.round((Date.now() - at) / 60_000));
  return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt` : m < 1440 ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / 1440)} hari`;
};

export const Avatar = ({ name, photo }: { name: string; photo?: string }) =>
  photo ? <img className="pfp" src={photo} alt="" loading="lazy" /> : <span className="pfp" aria-hidden="true">{(name[0] ?? '?').toUpperCase()}</span>;

export const Media = ({ post }: { post: Post }) => (
  <>
    {post.kind === 'image' && <img className="post-media" src={post.media} alt={post.caption.slice(0, 80) || 'Foto unggahan'} loading="lazy" />}
    {post.kind === 'video' && <video className="post-media" src={post.media} controls playsInline preload="metadata" />}
    {post.kind === 'audio' && <audio controls preload="none" src={post.media} />}
    {post.music && <div className="music"><Music size={16} /><audio controls preload="none" src={post.music} /></div>}
  </>
);

interface Props {
  post: Post;
  me: string | null;
  profile?: Profile;
  likes: Record<string, boolean>;
  comments: Comment[];
  saved: boolean;
  onSeries: () => void;
  onChange: () => void;
  onHide: (uid: string) => void;
}

export function PostCard({ post, me, profile, likes, comments, saved, onSeries, onChange, onHide }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [liked, setLiked] = useState(!!(me && likes[me]));
  const mine = me === post.uid;
  const count = Object.keys(likes).filter((u) => u !== me).length + (liked ? 1 : 0);
  const name = profile?.name || post.name;

  const run = async (action: (s: typeof import('../lib/social')) => Promise<unknown>, done?: string) => {
    if (!me) return void (location.hash = '#/masuk');
    try {
      await action(await import('../lib/social'));
      if (done) toast(done);
      onChange();
    } catch {
      toast('Belum berhasil. Periksa koneksi.');
    }
  };
  const like = async () => {
    if (!me) return void (location.hash = '#/masuk');
    setLiked(!liked);
    navigator.vibrate?.(15);
    await (await import('../lib/social')).setLike(post.id, !liked).catch(() => setLiked(liked));
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText('');
    void run((s) => s.addComment(post.id, getData().name || 'Tanpa nama', value));
  };
  const boost = () => {
    if (balance(getData()) < BOOST.cost) return toast(`Perlu ${BOOST.cost} poin untuk promosi.`);
    if (!confirm(`Tukar ${BOOST.cost} poin agar unggahan ini tampil paling atas selama ${BOOST.hours} jam?`)) return;
    void run(async (s) => {
      await s.boostPost(post.id, Date.now() + BOOST.hours * 3_600_000);
      buy('boost', 'Promosi unggahan', BOOST.cost);
    }, 'Unggahan dipromosikan.');
  };
  const share = async () => {
    const message = `${name} di DailyChapter: ${post.caption}${post.media ? ` ${post.media}` : ''}`;
    try {
      if (isNative) await Share.share({ text: message });
      else if (navigator.share) await navigator.share({ text: message });
      else {
        await navigator.clipboard.writeText(message);
        toast('Disalin.');
      }
    } catch { /* dibatalkan */ }
  };

  return (
    <article className="card post">
      <header>
        <a href={`#/orang/${post.uid}`} className="author">
          <Avatar name={name} photo={profile?.photo || post.photo} />
          <span><strong>{name}</strong><small>{ago(post.at)}</small></span>
        </a>
        <span className="chip">{(post.boostUntil ?? 0) > Date.now() ? 'Dipromosikan' : post.category}</span>
      </header>
      {post.series && <button className="series" onClick={onSeries}>{post.series}{post.episode ? `, episode ${post.episode}` : ''}</button>}
      {post.caption && <p className="caption">{post.caption}</p>}
      <Media post={post} />
      <footer>
        <button className={liked ? 'liked' : ''} onClick={() => void like()} aria-pressed={liked} aria-label="Suka"><Heart size={20} key={String(liked)} />{count || ''}</button>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Komentar"><MessageCircle size={20} />{comments.length || ''}</button>
        <button onClick={() => void share()} aria-label="Bagikan"><Share2 size={20} /></button>
        <button className={saved ? 'liked' : ''} onClick={() => toggleSocial('saved', post.id)} aria-pressed={saved} aria-label="Simpan"><Bookmark size={20} fill={saved ? 'currentColor' : 'none'} /></button>
        <span />
        {mine ? (
          <>
            <button onClick={boost} aria-label="Promosikan"><Rocket size={20} /></button>
            <button onClick={() => confirm('Hapus unggahan ini?') && void run((s) => s.deletePost(post.id), 'Dihapus.')} aria-label="Hapus"><Trash2 size={20} /></button>
          </>
        ) : (
          <>
            <button onClick={() => confirm('Sembunyikan semua unggahan dari akun ini di HP-mu?') && onHide(post.uid)} aria-label="Sembunyikan akun"><EyeOff size={20} /></button>
            <button onClick={() => confirm('Laporkan unggahan ini sebagai tidak pantas?') && void run((s) => s.report(post.id), 'Terima kasih, sudah dilaporkan.')} aria-label="Laporkan"><Flag size={20} /></button>
          </>
        )}
      </footer>
      {open && (
        <div className="comments">
          {comments.map((c) => (
            <p key={c.id}><strong>{c.name}</strong> {c.text}
              {(c.uid === me || mine) && <button className="link" onClick={() => void run((s) => s.deleteComment(post.id, c.id))}>Hapus</button>}
            </p>
          ))}
          <form onSubmit={send}>
            <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Tulis komentar" aria-label="Tulis komentar" />
            <button className="primary">Kirim</button>
          </form>
        </div>
      )}
    </article>
  );
}
