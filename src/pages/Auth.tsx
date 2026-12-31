import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from '../components/Toaster';
import { GoogleMark } from '../components/GoogleMark';
import { clearMessage, loadCloud, login, loginEmail, register, resetPassword, SIGNED_OUT, useSession } from '../lib/session';

type Mode = 'masuk' | 'daftar' | 'lupa';

const leave = () => {
  localStorage.setItem('dailychapter:guest', '1');
  localStorage.removeItem(SIGNED_OUT);
  location.hash = '#/beranda';
};

export function Auth() {
  const { ready, user, message } = useSession();
  const [mode, setMode] = useState<Mode>('masuk');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    clearMessage();
    void loadCloud();
  }, []);
  useEffect(() => {
    if (user) leave();
  }, [user]);

  const go = (m: Mode) => {
    setMode(m);
    setError('');
    clearMessage();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'daftar' && !name.trim()) return setError('Isi nama panggilan Anda.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Isi email yang benar.');
    if (mode === 'daftar' && password.length < 8) return setError('Kata sandi minimal 8 karakter.');
    if (mode === 'masuk' && !password) return setError('Isi kata sandi.');
    setBusy(true);
    if (mode === 'masuk') await loginEmail(email, password);
    else if (mode === 'daftar') {
      if (await register(name.trim(), email, password)) toast('Akun dibuat. Cek email untuk verifikasi.');
    } else if (await resetPassword(email)) toast('Jika email terdaftar, tautan ganti sandi sudah dikirim.');
    setBusy(false);
  };

  return (
    <main className="auth">
      <div className="auth-hero">
        <img className="auth-logo" src="./logo.png" alt="" />
        <h1>DailyChapter</h1>
        <p>Make Every Day Count.</p>
      </div>
      <div className="auth-card">
        {mode !== 'lupa' && (
          <>
            <button className="google-btn" disabled={!ready} onClick={login}><GoogleMark /> {mode === 'daftar' ? 'Daftar dengan Google' : 'Masuk dengan Google'}</button>
            <p className="or"><span>atau pakai email</span></p>
          </>
        )}
        {mode !== 'lupa' ? (
          <div className="segmented tabs" role="group" aria-label="Masuk atau daftar" data-second={mode === 'daftar'}>
            <button aria-pressed={mode === 'masuk'} onClick={() => go('masuk')}>Masuk</button>
            <button aria-pressed={mode === 'daftar'} onClick={() => go('daftar')}>Daftar</button>
          </div>
        ) : <h2>Lupa kata sandi</h2>}

        <form onSubmit={submit} noValidate key={mode}>
          {mode === 'daftar' && (
            <label>Nama panggilan
              <input value={name} maxLength={30} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
            </label>
          )}
          <label>Email
            <input type="email" value={email} autoComplete="email" inputMode="email" onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode !== 'lupa' && (
            <label>Kata sandi
              <span className="password">
                <input type={show ? 'text' : 'password'} value={password} autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
          )}
          {(error || message) && <p className="error" role="alert">{error || message}</p>}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Sebentar…' : mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan'}
          </button>
        </form>
        <p className="muted agree">Dengan masuk atau daftar, kamu menyetujui <a href="#/privasi">Syarat & privasi</a>.</p>

        {mode === 'lupa' ? (
          <button className="link" onClick={() => go('masuk')}>Kembali ke halaman masuk</button>
        ) : mode === 'masuk' && <button className="link" onClick={() => go('lupa')}>Lupa kata sandi?</button>}
        <button className="link quiet" onClick={leave}>Pakai tanpa akun</button>
      </div>
    </main>
  );
}
