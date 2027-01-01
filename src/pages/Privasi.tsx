const PRIVACY: [string, string][] = [
  ['Yang disimpan di perangkat', 'Semua catatanmu: kebiasaan, ibadah, tugas, keuangan, jadwal kuliah, poin, Stop PMO, Stop Merokok, Stop Judol, jam tidur, dan setelan blokir.'],
  ['Yang disimpan di cloud', 'Bila kamu masuk dan cadangan cloud menyala, catatan disimpan di Google Firebase (server Singapura) di bawah akunmu, termasuk email dan nama dari akun masukmu. Termasuk Stop PMO, Stop Merokok, Stop Judol, dan jam tidur. Catatan ini tidak dienkripsi oleh aplikasi, jadi jangan tulis hal yang tidak boleh diketahui orang lain.'],
  ['Sosmed', 'Unggahan, komentar, suka, nama, foto, latar, dan bio bisa dilihat semua orang. Media disimpan di Cloudinary. Menghapus unggahan menghilangkannya dari aplikasi, tetapi berkas di Cloudinary bisa tetap ada.'],
  ['DailyChapter AI', 'Pertanyaan, berkas yang kamu lampirkan, memori, dan instruksi khusus diproses Google Gemini; berkasnya tidak disimpan DailyChapter. Riwayat obrolan ada di HP-mu. Bila kamu mengizinkan Sertakan dataku, kebiasaan, target berhenti (termasuk PMO, rokok, judi), tugas, jadwal, keuangan bulan ini, dan poin ikut dikirim; jawabannya bisa menyebut data itu. Catatan harian tidak ikut. Pertanyaan dan jawaban disimpan terenkripsi oleh DailyChapter, dapat dibuka pemilik aplikasi untuk melatih dan memperbaiki AI. Jawaban atas pertanyaan yang sama bisa dipakai ulang saat layanan AI bermasalah.'],
  ['Cadangan Google Drive', 'Hanya bila kamu menghubungkannya. Salinan semua catatan disimpan di folder khusus aplikasi pada Drive milikmu; DailyChapter tidak bisa membaca berkas Drive lainnya.'],
  ['Peringkat', 'Hanya bila kamu ikut: nama panggilan, gelar, dan poin terlihat oleh pengguna lain.'],
  ['Pesan pribadi', 'Pesan antar pengguna dikunci (terenkripsi) oleh server sebelum disimpan, sehingga tidak bisa dibaca dari database. Ini bukan enkripsi ujung ke ujung: pemilik aplikasi yang memegang kunci server secara teknis bisa membacanya. Kamu bisa memblokir pengguna yang mengganggu.'],
  ['Izin di Android', 'Aksesibilitas: melihat nama aplikasi yang dibuka, alamat situs di browser, teks halaman di browser bila filter dewasa atau judi menyala (diperiksa di HP saja dan tidak disimpan), dan geseran video pendek, untuk memblokir dan menghitung. Akses penggunaan: waktu layar dan jam tidur. Kalender dan notifikasi: pengingat. Nama aplikasi, alamat situs, dan waktu layar tidak dikirim ke cloud.'],
  ['Iklan dan penjualan data', 'DailyChapter tidak menampilkan iklan dan tidak menjual datamu.'],
  ['Pilihanmu', 'Di Profil kamu bisa mematikan cadangan cloud, menghapus salinan di cloud, mengekspor data, menghapus semua data, atau menghapus akun.'],
  ['Rating di halaman unduh', 'Bintang, nama, dan ulasan yang kamu kirim di halaman unduh ditampilkan untuk semua orang. Server juga mencatat tanda acak perangkat dan sidik alamat jaringan untuk membatasi kiriman berulang.'],
  ['Ajak teman', 'Server mencatat siapa mengundang siapa untuk memberi poin. Aplikasi Android membaca papan klip sekali, saat pertama dibuka, hanya untuk mencari kode undangan DailyChapter.'],
];
const TERMS: [string, string][] = [
  ['Pemakaian', 'DailyChapter adalah alat bantu membangun kebiasaan. Pakai untuk dirimu sendiri dan jangan memasang blokir di HP orang lain tanpa izinnya.'],
  ['Bukan nasihat ahli', 'Aplikasi ini bukan pengganti dokter, psikolog, konselor, atau penasihat keuangan. Ayat dan doa disediakan sebagai pengingat; periksa kembali dengan mushaf atau guru agamamu.'],
  ['Blokir dan pengingat', 'Blokir bisa dimatikan lewat Setelan HP dan tidak dijamin menangkap semua aplikasi atau situs. Pengingat bisa terlambat karena penghemat baterai.'],
  ['Aturan Sosmed', 'Dilarang mengunggah pornografi, kekerasan, kebencian, perundungan, penipuan, promosi judi, data pribadi orang lain, atau karya yang bukan hakmu. Unggahan yang dilaporkan tiga kali disembunyikan dan bisa dihapus pemilik aplikasi. Pengguna di bawah 13 tahun tidak boleh mengunggah.'],
  ['Poin dan uang', 'Poin tidak bernilai uang dan tidak bisa dicairkan. Celengan hadiah hanya catatan jatah dari uangmu sendiri.'],
  ['Tanggung jawab', 'Aplikasi masih dikembangkan dan disediakan apa adanya. Tidak ada sistem yang sepenuhnya aman, jadi simpan cadangan untuk data penting dan jangan menulis kata sandi atau nomor rekening di catatan.'],
  ['Perubahan', 'Syarat dan kebijakan ini bisa diperbarui mengikuti fitur baru.'],
];

export function Privasi() {
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Syarat & privasi</h1></header>
      {([['Kebijakan privasi', PRIVACY], ['Syarat dan ketentuan', TERMS]] as const).map(([title, list]) => (
        <section className="card legal" key={title}>
          <h2>{title}</h2>
          {list.map(([head, body]) => <div key={head}><h3>{head}</h3><p>{body}</p></div>)}
        </section>
      ))}
      <p className="muted">Berlaku sejak 1 Januari 2027. Pertanyaan atau permintaan hapus data: Instagram @raihanevermore.</p>
    </div>
  );
}
