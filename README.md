# DailyChapter

**Make Every Day Count.** Pelacak kebiasaan dan rutinitas pribadi. *Every day is a new chapter.*

## Menjalankan

```bash
npm install
npm run dev      # server pengembangan
npm test         # uji logika streak, XP, jadwal
npm run build    # hasil produksi di dist/
```

Stack: React, TypeScript, Vite. Data disimpan di `localStorage`; sinkronisasi opsional lewat Firebase. Bisa dipasang sebagai PWA dan dibuka offline.

## Status: Tahap 1, plus sinkronisasi dan PWA

Sudah ada: masuk/daftar (atau tanpa akun), jadwal harian, lencana pencapaian, Beranda, kebiasaan *dibangun* dan *dikurangi*, target hitungan, frekuensi per hari atau per minggu,
isi susulan 7 hari, kalender, progres mingguan/bulanan, XP, level, streak, tema terang/gelap, ekspor/pulihkan cadangan.

## APK Android

GitHub Actions (`.github/workflows/android.yml`) membangun APK tiap push ke `main`; unduh dari rilis **apk-terbaru**.
Di APK, pengingat berbunyi seperti alarm (banyak jam per kebiasaan, tombol Selesai dan Tunda), dijadwalkan
hingga 200 bunyi atau 30 hari ke depan (diperbarui tiap aplikasi dibuka), dan masuk memakai email.
Bangun lokal: `npm run android`, lalu buka folder `android` di Android Studio.

## Poin, peringkat, kalender, pembaruan

- Poin, misi, hadiah, gelar: `src/lib/rewards.ts`.
- Peringkat: `dailychapter/leaderboard` (opt-in). Skor dihitung di perangkat, jadi tidak anti-curang.
- Kalender: APK menulis ke kalender HP (`src/lib/calendar.ts`); web memakai tautan Google Calendar.
- Pembaruan: popup dari service worker (web) atau nomor build di rilis `apk-terbaru` (APK). Halaman unduh: `/unduh`.

## Scan produk

Foto kemasan dibaca di perangkat dengan Tesseract (`src/lib/ocr.ts`), lalu jenis produk ditentukan dari kata pada kemasan (`src/lib/products.ts`). Berkas mesin pembaca disalin ke `public/ocr` oleh `scripts/copy-ocr.mjs`.

## Scan teks

Deteksi otomatis berbasis aturan (`src/lib/parse.ts`) berjalan di perangkat, tanpa AI dan tanpa internet.

## Keputusan produk

- **Streak pemaaf.** Satu jadwal terlewat menahan streak; dua berturut-turut memutusnya.
- **Kebiasaan yang dikurangi butuh check-in** ("Berhasil" atau "Terpeleset"). Menganggap hari tanpa catatan sebagai
  berhasil akan memberi XP palsu saat aplikasi tidak dibuka.
- **Terpeleset tidak mengurangi XP.** Tidak ada hukuman.
- **XP dihitung dari catatan**, bukan disimpan terpisah, sehingga tidak bisa ganda saat batal centang atau sinkronisasi.
- **Satu catatan per kebiasaan per hari** dengan ID unik, sebagai dasar sinkronisasi tanpa duplikasi.
- **Arsip tidak menghapus riwayat** dan masa arsip tidak dihitung terlewat.
- **Navigasi 4 tab.** Tab Jadwal baru ditambahkan saat fiturnya ada.

## Firebase (sinkronisasi dan push)

Yang perlu disiapkan di Firebase Console proyek `evermoreproject23`:

1. **Authentication > Sign-in method:** aktifkan Email/Password dan Google.
2. **Authentication > Settings > Authorized domains:** tambahkan domain tempat aplikasi dipasang.
3. **Realtime Database > Rules:** **gabungkan** blok `dailychapter` dari `database.rules.json` ke aturan yang ada.
   Jangan menimpa aturan milik aplikasi lain. Jika aturan di root mengizinkan baca/tulis bebas,
   aturan di bawahnya tidak bisa mencabutnya, jadi data belum privat.

Data ada di `dailychapter/users/{uid}`. Yang terbaru menang per kebiasaan dan per catatan.

## Batasan saat ini

- Pengingat diatur per kebiasaan, tetapi hanya muncul selama aplikasi terbuka (termasuk di latar belakang,
  selama sistem tidak menghentikannya). Saat tertutup butuh server pengirim push.
- Mengubah frekuensi kebiasaan ikut mengubah perhitungan persentase dan streak masa lalu.
- Sinkronisasi menulis seluruh data tiap ada perubahan; cukup untuk pemakaian pribadi.

## Berikutnya

- Pengingat saat aplikasi tertutup, statistik lanjutan, unggah foto profil.
- Android (Capacitor) dengan notifikasi native.
