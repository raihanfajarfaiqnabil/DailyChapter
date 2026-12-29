import { isNative } from '../lib/native';
import { askPermission, testReminder } from '../lib/reminders';
import { toast } from '../components/Toaster';

const FAQ: [string, string][] = [
  ['Bagaimana membuat rutinitas berlangkah?', 'Buka Kebiasaan, pilih templat atau tekan Tambah, lalu isi bagian Langkah. Di Beranda, ketuk tanda panah untuk mencentang satu per satu.'],
  ['Cara memakai Scan teks?', 'Tempel daftar Anda. Judul diikuti daftar bernomor menjadi satu rutinitas; baris lain menjadi satu kebiasaan. Kata seperti "jam 7", "8 gelas", "3x seminggu", dan "kurangi" dikenali.'],
  ['Kenapa pengingat tidak berbunyi?', 'Pakai APK agar berbunyi saat aplikasi ditutup. Izinkan Notifikasi serta "Alarm & pengingat", matikan penghemat baterai untuk DailyChapter, dan cek mode senyap atau Jangan Ganggu.'],
  ['Apakah perlu internet?', 'Tidak untuk mencatat. Internet hanya untuk masuk, sinkronisasi, cadangan cloud, dan AI.'],
  ['Bagaimana cadangan bekerja?', 'Setelah masuk dan online, data tersinkron otomatis dan disalin sekali sehari ke cloud (7 hari terakhir). Pulihkan dari halaman Profil. Anda juga bisa ekspor berkas.'],
  ['Bagaimana streak dihitung?', 'Satu jadwal terlewat hanya menahan streak. Dua berturut-turut baru memutusnya.'],
];

export function Help() {
  const test = async () => {
    if (!(await askPermission())) return toast('Izin notifikasi belum diberikan.');
    await testReminder();
    toast(isNative ? 'Alarm uji berbunyi 10 detik lagi. Coba tutup aplikasinya.' : 'Notifikasi uji dikirim.');
  };
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Bantuan</h1></header>
      <button className="primary" onClick={() => void test().catch(() => toast('Notifikasi uji gagal.'))}>Uji pengingat</button>
      <h2>Pertanyaan umum</h2>
      {FAQ.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>)}
      <p className="muted">DailyChapter 0.2. Make Every Day Count.</p>
    </div>
  );
}
