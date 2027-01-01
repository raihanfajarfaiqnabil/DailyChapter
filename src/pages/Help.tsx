import { isNative } from '../lib/native';
import { askPermission, testReminder } from '../lib/reminders';
import { toast } from '../components/Toaster';

const FAQ: [string, string][] = [
  ['Bagaimana membuat rutinitas berlangkah?', 'Buka Kebiasaan, pilih templat atau tekan Tambah, lalu isi bagian Langkah. Di Beranda, ketuk kotaknya untuk mencentang langkah satu per satu.'],
  ['Cara memakai Scan teks?', 'Tempel daftar Anda. Judul diikuti daftar bernomor (atau judul bertitik dua) menjadi satu rutinitas. Kalimat bebas dipecah di kata seperti "lalu" dan "dan". Dikenali: "jam 7 malam", "setengah 6", "senin-jumat", "2x sehari", "3x seminggu", "8 gelas", dan "kurangi".'],
  ['Cara memakai Scan produk?', 'Foto bagian depan kemasan, satu produk per foto, tegak dan terang. Aplikasi membaca tulisannya, mengenali jenisnya, lalu menyusun urutan pagi dan malam. Periksa jenis, nama, dan waktunya sebelum menyimpan. Di web, pemakaian pertama perlu internet untuk mengunduh pembaca teks.'],
  ['Bagaimana poin, misi, dan hadiah bekerja?', 'Tiap kebiasaan selesai memberi 10 poin. Klaim misi di halaman Reward untuk bonus. Poin bisa ditukar dengan hadiah buatanmu sendiri atau bingkai kartu bagikan.'],
  ['Siapa yang bisa melihatku di peringkat?', 'Hanya bila kamu menekan Ikut peringkat. Pengguna yang masuk akun bisa melihat nama panggilan, gelar, dan poin. Kamu bisa keluar kapan saja.'],
  ['Bagaimana masuk ke Google Calendar?', 'Di APK: buka Jadwal lalu tekan Sinkronkan otomatis. Di web: ketuk tiap jadwal di halaman Jadwal lalu simpan di Google Calendar.'],
  ['Kenapa pengingat tidak berbunyi?', 'Pakai APK agar berbunyi saat aplikasi ditutup. Izinkan Notifikasi serta "Alarm & pengingat", matikan penghemat baterai untuk DailyChapter, dan cek mode senyap atau Jangan Ganggu.'],
  ['Apa itu Timer fokus?', 'Hitung mundur dari Beranda. Pilih kebiasaan agar tercatat otomatis saat waktunya habis.'],
  ['Siapa yang melihat catatan harian?', 'Catatan disimpan di perangkat ini, dan ikut tersinkron ke cloud bila Anda masuk akun. Ringkasan mingguan yang dibagikan tidak memuat isi catatan.'],
  ['Apakah perlu internet?', 'Tidak untuk mencatat. Internet hanya untuk masuk, sinkronisasi, dan cadangan cloud.'],
  ['Bagaimana cadangan bekerja?', 'Setelah masuk dan online, data tersinkron otomatis dan disalin sekali sehari ke cloud (7 hari terakhir). Pulihkan dari halaman Profil. Anda juga bisa ekspor berkas.'],
  ['Bagaimana Tugas hari ini bekerja?', 'Untuk hal sekali jalan, bukan kebiasaan. Tugas yang belum selesai otomatis terbawa ke hari berikutnya.'],
  ['Bagaimana mencatat air minum?', 'Di Beranda, tekan tombol tambah setiap habis satu gelas. Sasarannya 8 gelas sehari. Sesuaikan dengan anjuran dokter bila kamu punya kondisi khusus.'],
  ['Bagaimana mencatat pemasukan dan pengeluaran?', 'Buka Keuangan dari Beranda, pilih Pengeluaran atau Pemasukan, lalu kategorinya. Ketik jumlah seperti 25000, 25rb, atau 1,5jt, lalu keterangannya. Atur batas bulanan agar sisa jatah belanja terlihat. Panah di atas membuka bulan sebelumnya. Saldo dihitung dari semua yang kamu catat, bukan dari rekening bank.'],
  ['Bagaimana pengingat layar penuh?', 'Di Profil, tab Tampilan, nyalakan lalu beri izin tampil di atas aplikasi lain. Tekan Coba sekarang untuk mengujinya. Beberapa HP juga perlu izin baterai tanpa batasan.'],
  ['Bagaimana mencadangkan ke Google Drive?', 'Di Profil, tab Akun & data, tekan Hubungkan Google Drive. Setelah itu salinan diperbarui otomatis selama sambungan aktif. Di web sambungan berlaku sekitar satu jam, lalu perlu disambungkan lagi.'],
  ['Poin ibadah dihitung bagaimana?', 'Tiap salat 5 poin. Istighfar dan selawat masing-masing 5 poin saat mencapai 100. Tilawah, tahajud, dan puasa 5 poin, duha dan sedekah 3 poin. Poin ini catatan pribadi, bukan ukuran pahala. Ikut peringkat itu pilihan.'],
  ['Apakah data Stop PMO ikut tersinkron?', 'Ya, bila kamu masuk dan cadangan cloud menyala. Tidak dienkripsi, dan tidak masuk peringkat. Kamu bisa membagikannya sendiri lewat tombol di halaman Stop.'],
  ['Bagaimana Stop Merokok menghitung?', 'Isi berapa batang dan rupiah yang biasa habis per hari. Aplikasi mengalikannya dengan hari tanpa rokok, jadi angkanya perkiraan. Catatannya ikut tersimpan di akunmu bila cadangan cloud menyala.'],
  ['Bagaimana memblokir aplikasi dan situs?', 'Hanya di APK Android. Buka Waktu layar, beri izin aksesibilitas, lalu pilih aplikasi atau tulis alamat situs. Bila izinnya abu-abu, buka Info aplikasi, ketuk menu titik tiga, lalu Izinkan setelan terbatas. Blokir situs bekerja di browser umum seperti Chrome, tidak di browser dalam aplikasi lain.'],
  ['Bagaimana jam tidur terdeteksi?', 'Di APK Android, beri izin Akses penggunaan. Aplikasi memperkirakan tidur dari jeda layar mati terpanjang di malam hari. Buka menu Jam tidur untuk melihat dan mengoreksinya. Catatannya ikut tersimpan di akunmu bila cadangan cloud menyala.'],
  ['Bagaimana waktu layar dan blokir otomatis bekerja?', 'Di APK Android, buka Waktu layar. Waktu layar butuh izin Akses penggunaan, hitungan video dan blokir butuh izin aksesibilitas. Pilih batas harian; aplikasi dan situs pilihanmu diblokir saat batasnya habis.'],
  ['Apa isi Stop Judol?', 'Hitungan hari tanpa judi, perkiraan uang yang tidak hilang, daftar tindakan, ayat dan doa. Catatannya ikut tersimpan di akunmu bila cadangan cloud menyala. Di APK, menu Waktu layar juga bisa memblokir situs judi.'],
  ['Bagaimana pengingat kuliah atau sekolah?', 'Buka Kuliah, isi nama, hari, jam mulai, dan jam berangkat (boleh kosong, dianggap 1 jam sebelum mulai). Pengingat siap-siap berbunyi sebelum kelas, lalu saat waktunya berangkat. Ketuk ikon pensil untuk mengubah. Tugas dan ujian diingatkan sehari dan 3 jam sebelum tenggat.'],
  ['Apa yang terjadi saat jam belajar?', 'Di APK dengan izin blokir, aplikasi lain ditutup sampai jam belajar selesai. Telepon, jam, keyboard, dan Setelan tetap bisa dibuka, dan kamu bisa memilih aplikasi yang boleh.'],
  ['Apakah poin bisa jadi uang?', 'Celengan hadiah mengubah poin menjadi jatah uang yang boleh kamu pakai dari uangmu sendiri. Aplikasi tidak membayar atau mengirim uang.'],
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
      <p className="muted">DailyChapter 0.4. Make Every Day Count.</p>
    </div>
  );
}
