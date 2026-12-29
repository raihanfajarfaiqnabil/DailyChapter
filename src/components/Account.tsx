import { useEffect, useState } from 'react';
import { format } from '../lib/date';
import { listBackups, restoreBackup } from '../lib/session';
import { deleteAccount, disableNotifications, enableNotifications, loadCloud, logout, resetPassword, useSession } from '../lib/session';
import { isNative } from '../lib/native';
import { toast } from './Toaster';

const STATUS = { syncing: 'Menyinkronkan…', synced: 'Tersinkron.', error: 'Sinkronisasi gagal. Data tetap aman di perangkat ini.' };

export function Account() {
  const { user, status, token, message } = useSession();
  useEffect(() => void loadCloud(), []);
  const [backups, setBackups] = useState<string[] | null>(null);
  const showBackups = async () => setBackups(await listBackups().catch(() => []));
  const canNotify = !isNative && 'Notification' in window && 'serviceWorker' in navigator;

  if (!user)
    return (
      <section className="panel account">
        <h2>Akun</h2>
        <p className="muted">Masuk untuk menyimpan catatan di cloud dan memakainya di perangkat lain.</p>
        <div className="buttons"><a className="primary" href="#/masuk">Masuk atau daftar</a></div>
      </section>
    );

  return (
    <section className="panel account">
      <div className="who">
        {user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{(user.name || user.email).charAt(0).toUpperCase()}</span>}
        <div>
          <strong>{user.name || user.email}</strong>
          <small>{user.email}</small>
          <small role="status">{navigator.onLine ? STATUS[status] : 'Offline. Akan disinkronkan saat tersambung.'}</small>
        </div>
      </div>
      <div className="buttons">
        {canNotify && (
          <button className="secondary" onClick={token ? disableNotifications : enableNotifications}>
            {token ? 'Matikan notifikasi' : 'Aktifkan notifikasi'}
          </button>
        )}
        {user.password && (
          <button className="secondary" onClick={async () => (await resetPassword(user.email)) && toast('Tautan ganti kata sandi dikirim ke email Anda.')}>
            Ganti kata sandi
          </button>
        )}
        <button className="secondary" onClick={logout}>Keluar</button>
        <button className="secondary danger" onClick={async () =>
          confirm('Hapus akun beserta semua data di cloud dan perangkat ini? Ini tidak bisa dibatalkan.') && (await deleteAccount()) && toast('Akun dihapus.')}>
          Hapus akun
        </button>
      </div>
      <h3>Cadangan otomatis</h3>
      <p className="muted">Disalin sekali sehari saat online, 7 hari terakhir.</p>
      <div className="buttons">
        {backups === null ? <button className="secondary" onClick={showBackups}>Lihat cadangan</button>
          : !backups.length ? <p className="muted">Belum ada cadangan.</p>
          : backups.map((d) => (
            <button key={d} className="secondary" onClick={async () =>
              confirm('Ganti data sekarang dengan cadangan tanggal ini?') && (await restoreBackup(d)) && toast('Cadangan dipulihkan.')}>
              {format(d, { day: 'numeric', month: 'short' })}
            </button>
          ))}
      </div>
      <p className="muted">Data tetap ada di perangkat ini setelah keluar.</p>
      {message && <p className="error" role="alert">{message}</p>}
    </section>
  );
}
