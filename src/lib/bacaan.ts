// Disalin dari naskah pemilik aplikasi.
export interface Bacaan { title: string; arab: string; latin: string; meaning: string; times?: number; source?: string }

export const BACAAN: [string, Bacaan[]][] = [
 [
  "Istighfar",
  [
   {
    "title": "Istighfar pendek",
    "arab": "أَسْتَغْفِرُ اللَّهَ",
    "latin": "Astaghfirullāh.",
    "meaning": "Aku memohon ampun kepada Allah."
   },
   {
    "title": "Istighfar lengkap",
    "arab": "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ",
    "latin": "Astaghfirullāhal-'aẓīm.",
    "meaning": "Aku memohon ampun kepada Allah Yang Mahaagung.",
    "times": 3
   },
   {
    "title": "Sayyidul Istighfar",
    "arab": "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    "latin": "Allāhumma anta rabbī, lā ilāha illā anta, khalaqtanī wa ana 'abduka, wa ana 'alā 'ahdika wa wa'dika mastatha'tu. A'ūdzu bika min syarri mā shana'tu. Abū'u laka bini'matika 'alayya, wa abū'u bidzanbī, faghfir lī, fa innahū lā yaghfirudz-dzunūba illā anta.",
    "meaning": "Ya Allah, Engkau adalah Tuhanku, tidak ada Tuhan selain Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku berusaha memenuhi janji kepada-Mu semampuku. Aku berlindung kepada-Mu dari keburukan perbuatanku. Aku mengakui nikmat-Mu kepadaku dan mengakui dosaku. Maka ampunilah aku karena tidak ada yang mengampuni dosa selain Engkau.",
    "source": "HR. Bukhari no. 6306"
   }
  ]
 ],
 [
  "Selawat",
  [
   {
    "title": "Selawat pendek",
    "arab": "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",
    "latin": "Allāhumma ṣalli 'alā Muḥammad.",
    "meaning": "Ya Allah, limpahkanlah selawat kepada Nabi Muhammad."
   },
   {
    "title": "Selawat Ibrahimiyah",
    "arab": "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ.",
    "latin": "Allāhumma ṣalli 'alā Muḥammad wa 'alā āli Muḥammad, kamā ṣallaita 'alā Ibrāhīma wa 'alā āli Ibrāhīm, innaka ḥamīdum majīd.",
    "meaning": "Ya Allah, limpahkanlah rahmat kepada Nabi Muhammad dan keluarga Nabi Muhammad sebagaimana Engkau telah melimpahkan rahmat kepada Nabi Ibrahim dan keluarga Nabi Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia."
   }
  ]
 ],
 [
  "Zikir harian",
  [
   {
    "title": "Tasbih",
    "arab": "سُبْحَانَ اللَّهِ",
    "latin": "Subḥānallāh",
    "meaning": "Mahasuci Allah."
   },
   {
    "title": "Tahmid",
    "arab": "الْحَمْدُ لِلَّهِ",
    "latin": "Alḥamdulillāh",
    "meaning": "Segala puji bagi Allah."
   },
   {
    "title": "Takbir",
    "arab": "اللَّهُ أَكْبَرُ",
    "latin": "Allāhu akbar",
    "meaning": "Allah Maha Besar."
   },
   {
    "title": "Tahlil",
    "arab": "لَا إِلَهَ إِلَّا اللَّهُ",
    "latin": "Lā ilāha illallāh",
    "meaning": "Tidak ada Tuhan selain Allah."
   },
   {
    "title": "Hauqalah",
    "arab": "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    "latin": "Lā ḥaula wa lā quwwata illā billāh",
    "meaning": "Tidak ada daya dan kekuatan kecuali dengan pertolongan Allah."
   }
  ]
 ]
];

export const SETELAH_SALAT: Bacaan[] = [
 {
  "title": "Istighfar",
  "arab": "أَسْتَغْفِرُ اللَّهَ",
  "latin": "Astaghfirullāh.",
  "meaning": "Aku memohon ampun kepada Allah.",
  "times": 3
 },
 {
  "title": "Doa setelah salam",
  "arab": "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
  "latin": "Allāhumma antas-salām wa minkas-salām, tabārakta yā dzal-jalāli wal-ikrām.",
  "meaning": "Ya Allah, Engkaulah Yang Maha Sejahtera, dari-Mu kesejahteraan, Mahasuci Engkau, wahai Tuhan pemilik keagungan dan kemuliaan."
 },
 {
  "title": "Tasbih",
  "arab": "سُبْحَانَ اللَّهِ",
  "latin": "Subḥānallāh",
  "meaning": "Mahasuci Allah.",
  "times": 33
 },
 {
  "title": "Tahmid",
  "arab": "الْحَمْدُ لِلَّهِ",
  "latin": "Alḥamdulillāh",
  "meaning": "Segala puji bagi Allah.",
  "times": 33
 },
 {
  "title": "Takbir",
  "arab": "اللَّهُ أَكْبَرُ",
  "latin": "Allāhu akbar",
  "meaning": "Allah Maha Besar.",
  "times": 33
 },
 {
  "title": "Penyempurna seratus",
  "arab": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
  "latin": "Lā ilāha illallāhu waḥdahū lā syarīka lah, lahul-mulku wa lahul-ḥamdu wa huwa 'alā kulli syai'in qadīr.",
  "meaning": "Tidak ada Tuhan selain Allah semata, tidak ada sekutu bagi-Nya. Milik-Nya kerajaan dan segala pujian, dan Dia Mahakuasa atas segala sesuatu."
 }
];

export const JADWAL_AMALAN: [string, string][] = [
 [
  "Setelah Subuh",
  "Istighfar, zikir pagi, selawat"
 ],
 [
  "Pagi hari",
  "Membaca Al-Qur'an"
 ],
 [
  "Setelah Zuhur",
  "Zikir setelah salat"
 ],
 [
  "Setelah Asar",
  "Zikir petang"
 ],
 [
  "Setelah Magrib",
  "Zikir setelah salat"
 ],
 [
  "Setelah Isya",
  "Istighfar, selawat, doa"
 ],
 [
  "Sebelum tidur",
  "Ayat Kursi dan tiga surah perlindungan"
 ]
];
