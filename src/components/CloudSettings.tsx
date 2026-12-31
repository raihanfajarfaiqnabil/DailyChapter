import { useState, type FormEvent } from 'react';
import { PRIVATE_KEY } from '../lib/private';
import { cloudEnabled, removePrivateBackup, setCloud, unlockPrivate, useSession } from '../lib/session';
import { toast } from './Toaster';

export function CloudSettings() {
  const { user } = useSession();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [on, setOn] = useState(() => !!localStorage.getItem(PRIVATE_KEY));
  const cloud = cloudEnabled();

  const unlock = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast('Sandi minimal 8 karakter.');
    setBusy(true);
    const result = await unlockPrivate(password);
    setBusy(false);
    if (result === 'salah') return toast('Sandi tidak cocok dengan cadangan yang ada.');
    if (result === 'gagal') return toast('Belum bisa tersambung ke cloud.');
    setPassword('');
    setOn(true);
    if (result === 'pulih') {
      toast('Catatan pribadi dipulihkan.');
      setTimeout(() => location.reload(), 1200);
    } else toast('Cadangan catatan pribadi aktif.');
  };

  return (
    <section className="card">
      <h2>Cadangan cloud</h2>
      <label className="switch"><input type="checkbox" checked={cloud} onChange={async (e) => {
        const next = e.target.checked;
        const wipe = !next && !!user && confirm('Hapus juga salinan yang sudah ada di cloud? Pilih Batal untuk membiarkannya.');
        await setCloud(next, wipe);
      }} /> Simpan catatan ke cloud</label>
      <p className="muted">{!user ? 'Masuk dulu agar catatanmu tersimpan di cloud.' : cloud ? 'Kebiasaan, ibadah, keuangan, jadwal, dan poin tersimpan otomatis.' : 'Catatan hanya ada di perangkat ini. Bila aplikasi dihapus, datanya hilang.'}</p>

      {user && cloud && (
        <>
          <h2>Catatan pribadi</h2>
          {on ? (
            <>
              <p className="muted">Stop PMO, Stop Merokok, Stop Judol, jam tidur, dan warna tampilan dicadangkan dalam bentuk terenkripsi.</p>
              <button className="secondary" onClick={async () => {
                if (!confirm('Hapus cadangan catatan pribadi dari cloud? Catatan di HP ini tetap ada.')) return;
                if (await removePrivateBackup()) setOn(false);
              }}>Matikan dan hapus dari cloud</button>
            </>
          ) : (
            <form onSubmit={unlock}>
              <p className="muted">Buat sandi khusus untuk Stop PMO, Stop Merokok, Stop Judol, dan jam tidur. Di HP baru, ketik sandi yang sama untuk memulihkan. Sandi yang lupa tidak bisa kami kembalikan.</p>
              <label>Sandi catatan pribadi<input type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              <button className="primary" disabled={busy}>{busy ? 'Memproses…' : 'Aktifkan atau pulihkan'}</button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
