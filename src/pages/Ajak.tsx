import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, Gift, Send } from 'lucide-react';
import { Share } from '@capacitor/share';
import { toast } from '../components/Toaster';
import { FRIEND_POINTS, INVITER_POINTS, syncInvite, useCode, type InviteStatus } from '../lib/invite';
import { inviteLink, pendingCode } from '../lib/links';
import { isNative } from '../lib/native';
import { useSession } from '../lib/session';

const copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => toast(done), () => toast('Tidak bisa menyalin.'));

export function Ajak() {
  const { user } = useSession();
  const [status, setStatus] = useState<InviteStatus | null>(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState(pendingCode);

  const load = useCallback(() => {
    setError('');
    syncInvite().then(setStatus, (e: Error) => setError(e.message));
  }, []);
  useEffect(() => { if (user) load(); }, [load, user?.uid]);

  const share = async () => {
    const url = inviteLink(status!.code);
    const text = `Ayo bangun kebiasaan bareng di DailyChapter. Pakai kode ${status!.code}, kita sama-sama dapat poin.`;
    try {
      if (isNative) await Share.share({ text, url });
      else if (navigator.share) await navigator.share({ text, url });
      else await copy(`${text} ${url}`, 'Tautan undangan disalin.');
    } catch { /* dibatalkan */ }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    useCode(code.trim()).then(() => { toast(`Berhasil. Kamu dapat ${FRIEND_POINTS} poin.`); load(); }, (x: Error) => toast(x.message));
  };

  return (
    <div className="page narrow">
      <h1>Ajak teman</h1>
      <section className="card invite">
        <Gift size={34} />
        <p>Kamu dapat <strong>{INVITER_POINTS} poin</strong> per teman baru, temanmu dapat <strong>{FRIEND_POINTS} poin</strong>.</p>
        {!user ? <a className="primary wide" href="#/masuk">Masuk untuk mengambil kode</a>
          : status ? (
            <>
              <button className="code" onClick={() => void copy(status.code, 'Kode disalin.')} aria-label={`Salin kode ${status.code}`}>{status.code} <Copy size={18} /></button>
              <button className="primary wide" onClick={() => void share()}><Send size={18} /> Bagikan undangan</button>
              <p className="muted">{status.count} teman sudah bergabung ({status.count * INVITER_POINTS} poin). Dihitung sampai 20 teman.</p>
            </>
          ) : error ? <><p className="error" role="alert">{error}</p><button className="secondary" onClick={load}>Coba lagi</button></>
            : <div className="skeleton" aria-label="Memuat" />}
      </section>

      {status && !status.used && status.canUse && (
        <form className="card" onSubmit={submit}>
          <h2>Punya kode undangan?</h2>
          <input value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 huruf atau angka" aria-label="Kode undangan" />
          <button className="primary wide" disabled={code.trim().length !== 8}>Pakai kode</button>
        </form>
      )}
      {status?.used && <p className="muted">Kamu sudah bergabung lewat undangan.</p>}
    </div>
  );
}
