import { useEffect } from 'react';
import { disableNotifications, enableNotifications, loadCloud, login, logout, useSession } from '../lib/session';

const STATUS = { syncing: 'Menyinkronkan…', synced: 'Tersinkron.', error: 'Sinkronisasi gagal. Data tetap aman di perangkat ini.' };

export function Account() {
  const { ready, user, status, token, message } = useSession();
  useEffect(() => void loadCloud(), []);
  const canNotify = 'Notification' in window && 'serviceWorker' in navigator;

  return (
    <>
      <h2>Akun dan sinkronisasi</h2>
      {user ? (
        <>
          <p>{user.email}</p>
          <p className="muted" role="status">{navigator.onLine ? STATUS[status] : 'Offline. Akan disinkronkan saat tersambung.'}</p>
          <div className="buttons">
            {canNotify && (
              <button className="secondary" onClick={token ? disableNotifications : enableNotifications}>
                {token ? 'Matikan notifikasi' : 'Aktifkan notifikasi'}
              </button>
            )}
            <button className="secondary" onClick={logout}>Keluar</button>
          </div>
          <p className="muted">Jam pengingat diatur di tiap kebiasaan. Pengiriman saat aplikasi tertutup belum tersedia. Data tetap ada di perangkat ini setelah keluar.</p>
        </>
      ) : (
        <>
          <p className="muted">Masuk untuk menyimpan catatan di cloud dan memakainya di perangkat lain.</p>
          <div className="buttons"><button className="secondary" disabled={!ready} onClick={login}>Masuk dengan Google</button></div>
        </>
      )}
      {message && <p className="error" role="alert">{message}</p>}
    </>
  );
}
