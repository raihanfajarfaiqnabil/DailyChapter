import { ask } from './Dialog';
import { useEffect, useState, type ReactNode } from 'react';
import { ChevronRight, History, KeyRound, LogOut, Trash2, Unplug, Bell } from 'lucide-react';
import { format } from '../lib/date';
import { deleteAccount, disableNotifications, disconnectGoogle, enableNotifications, listBackups, loadCloud, logout, resetPassword, restoreBackup, useSession } from '../lib/session';
import { isNative } from '../lib/native';
import { GoogleMark } from './GoogleMark';
import { toast } from './Toaster';

const STATUS = { syncing: 'Menyinkronkan…', synced: 'Tersinkron', error: 'Sinkronisasi gagal, data aman di HP ini' };

const Item = ({ icon, label, onClick, danger }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean }) => (
  <li><button className={`row ${danger ? 'danger' : ''}`} onClick={onClick}>
    <span className="row-icon">{icon}</span><span className="row-text"><strong>{label}</strong></span><ChevronRight size={18} />
  </button></li>
);

export function Account() {
  const { user, status, token, message } = useSession();
  useEffect(() => void loadCloud(), []);
  const [backups, setBackups] = useState<string[] | null>(null);
  const canNotify = !isNative && 'Notification' in window && 'serviceWorker' in navigator;

  if (!user)
    return (
      <section className="card account">
        <h2>Akun</h2>
        <p className="muted">Masuk agar catatanmu tersimpan di cloud dan bisa dibuka di HP lain.</p>
        <a className="google-btn" href="#/masuk"><GoogleMark /> Masuk dengan Google</a>
        <a className="link" href="#/masuk">Masuk atau daftar dengan email</a>
      </section>
    );

  return (
    <>
      <section className="card account">
        <div className="who">
          {user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{(user.name || user.email).charAt(0).toUpperCase()}</span>}
          <div>
            <strong>{user.name || user.email}</strong>
            <small>{user.email}</small>
            <small role="status" className={`sync ${status}`}>{navigator.onLine ? STATUS[status] : 'Offline, disinkronkan saat tersambung'}</small>
          </div>
        </div>
        {user.google && <p className="provider"><GoogleMark /> Terhubung dengan Google</p>}
        {message && <p className="error" role="alert">{message}</p>}
      </section>

      <ul className="rows">
        {canNotify && <Item icon={<Bell size={20} />} label={token ? 'Matikan notifikasi web' : 'Aktifkan notifikasi web'} onClick={token ? disableNotifications : enableNotifications} />}
        {user.password && <Item icon={<KeyRound size={20} />} label="Ganti kata sandi" onClick={async () => (await resetPassword(user.email)) && toast('Tautan ganti kata sandi dikirim ke email Anda.')} />}
        <Item icon={<History size={20} />} label="Cadangan harian" onClick={async () => setBackups(await listBackups().catch(() => []))} />
        {user.google && <Item icon={<Unplug size={20} />} label="Putuskan akun Google" onClick={() => void ask('Putuskan akun Google dari DailyChapter di perangkat ini? Catatan di HP tetap ada.', { ok: 'Putuskan', danger: true }).then((ok) => void (ok && disconnectGoogle()))} />}
        <Item icon={<LogOut size={20} />} label="Keluar" onClick={() => void ask('Yakin mau keluar dari akun ini?', { ok: 'Keluar', cancel: 'Tetap di sini' }).then((ok) => void (ok && logout()))} />
        <Item icon={<Trash2 size={20} />} label="Hapus akun" danger onClick={async () =>
          (await ask('Hapus akun beserta semua data di cloud dan perangkat ini? Ini tidak bisa dibatalkan.', { ok: 'Hapus akun', danger: true })) && (await deleteAccount()) && toast('Akun dihapus.')} />
      </ul>

      {backups && (
        <section className="card">
          <h2>Cadangan harian</h2>
          {!backups.length ? <p className="muted">Belum ada cadangan.</p> : (
            <div className="buttons">
              {backups.map((d) => (
                <button key={d} className="secondary" onClick={async () =>
                  (await ask('Ganti data sekarang dengan cadangan tanggal ini?', { ok: 'Pulihkan' })) && (await restoreBackup(d)) && toast('Cadangan dipulihkan.')}>
                  {format(d, { day: 'numeric', month: 'short' })}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
