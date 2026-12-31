import { useEffect, useState } from 'react';
import { Crown, RefreshCw } from 'lucide-react';
import type { Score } from '../lib/cloud';
import { toKey, weekStart } from '../lib/date';
import { joinedBoard, loadCloud, publishScore, readScores, setBoard, useSession } from '../lib/session';

export function Leaderboard() {
  const { user, ready, message } = useSession();
  const [scores, setScores] = useState<Record<string, Score> | null>(null);
  const [mode, setMode] = useState<'week' | 'month' | 'all'>('week');
  const [joined, setJoined] = useState(joinedBoard);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      await publishScore();
      setScores(await readScores());
    } catch {
      setError('Peringkat belum bisa dimuat. Periksa koneksi lalu coba lagi.');
    }
  };
  useEffect(() => void loadCloud(), []);
  useEffect(() => {
    if (user) void load();
  }, [user]);

  const week = weekStart(toKey(new Date()));
  const month = toKey(new Date()).slice(0, 7);
  const points = (s: Score) => Number(mode === 'all' ? s.points : mode === 'month' ? (s.month === month ? s.monthPoints : 0) : s.week === week ? s.weekPoints : 0) || 0;
  const rows = Object.entries(scores ?? {}).filter(([, s]) => s && typeof s.name === 'string' && points(s) > 0).sort(([, a], [, b]) => points(b) - points(a));
  const mine = rows.findIndex(([uid]) => uid === user?.uid);

  const toggle = async () => {
    const next = !joined;
    if (await setBoard(next)) {
      setJoined(next);
      await load();
    }
  };

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>Peringkat</h1>
        {user && <button className="icon-btn" onClick={load} aria-label="Muat ulang"><RefreshCw size={20} /></button>}
      </header>

      {!user ? (
        <div className="empty">
          <Crown size={56} />
          <h2>Masuk untuk melihat peringkat</h2>
          <p>{ready || !localStorage.getItem('dailychapter:owner') ? 'Bandingkan poin dengan pengguna lain.' : 'Sedang memeriksa akun…'}</p>
          <a className="primary" href="#/masuk">Masuk atau daftar</a>
        </div>
      ) : (
        <>
          <section className="join">
            <p>{joined ? `Kamu ikut peringkat${mine >= 0 ? `, urutan ke-${mine + 1}` : ''}.` : 'Ikut peringkat akan menampilkan nama panggilan, gelar, dan poinmu ke pengguna lain.'}</p>
            <button className={joined ? 'secondary' : 'primary'} onClick={toggle}>{joined ? 'Keluar dari peringkat' : 'Ikut peringkat'}</button>
          </section>
          <div className="segmented" role="group" aria-label="Periode">
            <button aria-pressed={mode === 'week'} onClick={() => setMode('week')}>Minggu ini</button>
            <button aria-pressed={mode === 'month'} onClick={() => setMode('month')}>Bulan ini</button>
            <button aria-pressed={mode === 'all'} onClick={() => setMode('all')}>Sepanjang waktu</button>
          </div>
          {(error || message) && <p className="error" role="alert">{error || message}</p>}
          {scores && !rows.length && <p className="muted">Belum ada peserta. Jadilah yang pertama.</p>}
          {mine >= 0 && (
            <p className="muted">
              Posisimu ke-{mine + 1} dari {rows.length} dengan {points(rows[mine][1]).toLocaleString('id-ID')} poin.
              {mine > 0 && ` Butuh ${(points(rows[mine - 1][1]) - points(rows[mine][1]) + 1).toLocaleString('id-ID')} poin lagi untuk naik.`}
            </p>
          )}
          <ol className="board">
            {rows.slice(0, 50).map(([uid, s], i) => (
              <li key={uid} className={`${i < 3 ? `top${i + 1}` : ''} ${uid === user.uid ? 'me' : ''}`} style={{ animationDelay: `${i * 45}ms` }}>
                <b>{i === 0 ? <Crown size={20} aria-label="Urutan 1" /> : i + 1}</b>
                <span><strong>{s.name.slice(0, 30)}</strong><small>{String(s.title ?? '').slice(0, 40)}</small></span>
                <em>{Number(points(s)).toLocaleString('id-ID')}</em>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
