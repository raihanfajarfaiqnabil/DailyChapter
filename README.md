# DailyChapter

**Make Every Day Count.** Pelacak kebiasaan dan rutinitas pribadi. *Every day is a new chapter.*

## Menjalankan

```bash
npm install
npm run dev      # server pengembangan
npm test         # uji logika streak, XP, jadwal
npm run build    # hasil produksi di dist/
```

Stack: React, TypeScript, Vite. Data disimpan di `localStorage` perangkat.

## Status: Tahap 1 (Core Experience)

Sudah ada: Beranda, kebiasaan *dibangun* dan *dikurangi*, target hitungan, frekuensi per hari atau per minggu,
isi susulan 7 hari, kalender, progres mingguan/bulanan, XP, level, streak, tema terang/gelap, ekspor/pulihkan cadangan.

## Keputusan produk

- **Streak pemaaf.** Satu jadwal terlewat menahan streak; dua berturut-turut memutusnya.
- **Kebiasaan yang dikurangi butuh check-in** ("Berhasil" atau "Terpeleset"). Menganggap hari tanpa catatan sebagai
  berhasil akan memberi XP palsu saat aplikasi tidak dibuka.
- **Terpeleset tidak mengurangi XP.** Tidak ada hukuman.
- **XP dihitung dari catatan**, bukan disimpan terpisah, sehingga tidak bisa ganda saat batal centang atau sinkronisasi.
- **Satu catatan per kebiasaan per hari** dengan ID unik, sebagai dasar sinkronisasi tanpa duplikasi.
- **Arsip tidak menghapus riwayat** dan masa arsip tidak dihitung terlewat.
- **Navigasi 4 tab.** Tab Jadwal baru ditambahkan saat fiturnya ada.

## Batasan saat ini

- Belum bisa dipasang sebagai PWA atau dibuka tanpa jaringan (belum ada service worker).
- Mengubah frekuensi kebiasaan ikut mengubah perhitungan persentase dan streak masa lalu.

## Berikutnya

- **Tahap 2:** jadwal, pengingat, achievement, statistik lanjutan, foto profil.
- **Tahap 3:** PWA, autentikasi, sinkronisasi cloud, Android (Capacitor) dengan notifikasi native.

Catatan pengingat: PWA tidak bisa menjamin notifikasi terjadwal saat aplikasi tertutup tanpa server push.
Pengingat yang andal tanpa server baru tersedia di versi Android.
