import { ask } from './Dialog';
import { useState } from 'react';
import { CloudUpload, DatabaseBackup, HardDriveDownload, Unplug } from 'lucide-react';
import { backupNow, connectDrive, disconnectDrive, restoreDrive, useDrive } from '../lib/drive';
import { cloudEnabled, loadCloud, setCloud, useSession } from '../lib/session';
import { toast } from './Toaster';

const when = (t?: number) => (t ? new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'belum ada');

export function CloudSettings() {
  const { user, ready } = useSession();
  const drive = useDrive();
  const [busy, setBusy] = useState(false);
  const cloud = cloudEnabled();

  // Dipanggil tanpa await lebih dulu agar pop-up Google tidak diblokir.
  const run = (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    action()
      .then(() => done && toast(done))
      .catch((e: Error & { code?: string }) => e.code !== 'auth/popup-closed-by-user' && toast(e.code ? 'Belum berhasil tersambung ke Google.' : e.message))
      .finally(() => setBusy(false));
  };
  const restore = () => void ask('Ganti catatan di HP ini dengan cadangan Drive?', { ok: 'Pulihkan' }).then((ok) => ok && run(restoreDrive, 'Catatan dipulihkan dari Drive.'));
  const linked = drive.mode !== 'off';
  const expired = linked && (drive.expires ?? 0) <= Date.now();

  return (
    <>
      <section className="card">
        <h2>Cadangan cloud</h2>
        <label className="switch"><input type="checkbox" checked={cloud} onChange={async (e) => {
          const next = e.target.checked;
          const wipe = !next && !!user && (await ask('Hapus juga salinan yang sudah ada di cloud?', { ok: 'Hapus salinan', cancel: 'Biarkan saja', danger: true }));
          await setCloud(next, wipe);
        }} /> Simpan catatan ke cloud</label>
        <p className="muted">{!user ? 'Masuk dulu agar catatanmu tersimpan di cloud.' : cloud ? 'Semua catatan tersimpan otomatis, termasuk catatan Stop dan jam tidur.' : 'Catatan hanya ada di perangkat ini. Bila aplikasi dihapus, datanya hilang.'}</p>
      </section>

      <section className="card drive">
        <h2><DatabaseBackup size={20} /> Cadangan Google Drive</h2>
        {!linked ? (
          <>
            <p className="muted">Salinan kedua di Drive milikmu sendiri, tersimpan di folder khusus aplikasi. Diperbarui otomatis tiap catatan berubah.</p>
            <button className="primary" disabled={busy} onClick={() => run(connectDrive)} onPointerDown={() => !ready && void loadCloud()}><CloudUpload size={18} /> Hubungkan Google Drive</button>
          </>
        ) : (
          <>
            {drive.mode === 'pilih' ? (
              <p>Sudah ada cadangan dari {when(drive.saved)}. Pilih salah satu:</p>
            ) : <p className="muted" role="status">Cadangan terakhir: {when(drive.saved)}.</p>}
            {drive.error && <p className="error" role="alert">{drive.error}</p>}
            <div className="buttons">
              {expired && <button className="primary" disabled={busy} onClick={() => run(connectDrive)}>Sambungkan lagi</button>}
              <button className="secondary" disabled={busy} onClick={restore}><HardDriveDownload size={18} /> Pulihkan</button>
              <button className="secondary" disabled={busy} onClick={() => void (async () => { if (drive.mode !== 'pilih' || (await ask('Timpa cadangan lama dengan catatan di HP ini?', { ok: 'Timpa' }))) run(backupNow, 'Sudah dicadangkan ke Drive.'); })()}>
                <CloudUpload size={18} /> {drive.mode === 'pilih' ? 'Timpa dengan data HP ini' : 'Cadangkan sekarang'}
              </button>
              <button className="secondary" onClick={() => void disconnectDrive(true)}><Unplug size={18} /> Putuskan Drive</button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
