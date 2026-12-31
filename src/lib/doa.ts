export interface Doa { title: string; use: string; arab: string; latin: string; arti: string }

const TENANG: Doa = {
  title: 'QS. Ar-Ra’d: 28 (penggalan)', use: 'Untuk menenangkan hati',
  arab: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
  latin: 'Alā bidzikrillāhi tathma’innul-qulūb.',
  arti: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.',
};
const SUNGGUH: Doa = {
  title: 'QS. Al-‘Ankabut: 69 (penggalan)', use: 'Kesungguhan melawan kebiasaan buruk',
  arab: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
  latin: 'Walladzīna jāhadū fīnā lanahdiyannahum subulanā.',
  arti: 'Dan orang-orang yang bersungguh-sungguh untuk (mencari keridaan) Kami, benar-benar akan Kami tunjukkan kepada mereka jalan-jalan Kami.',
};

export const DOA_PMO: Doa[] = [
  TENANG,
  {
    title: 'QS. An-Nazi’at: 40–41', use: 'Untuk menahan hawa nafsu',
    arab: 'وَأَمَّا مَنْ خَافَ مَقَامَ رَبِّهِ وَنَهَى النَّفْسَ عَنِ الْهَوَىٰ فَإِنَّ الْجَنَّةَ هِيَ الْمَأْوَىٰ',
    latin: 'Wa ammā man khāfa maqāma rabbihī wa nahan-nafsa ‘anil-hawā. Fa innal-jannata hiyal-ma’wā.',
    arti: 'Adapun orang yang takut kepada kebesaran Tuhannya dan menahan diri dari keinginan hawa nafsunya, maka sungguh, surgalah tempat tinggalnya.',
  },
  {
    title: 'Doa (HR. Muslim no. 2721)', use: 'Meminta perlindungan dari hawa nafsu',
    arab: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    latin: 'Allāhumma innī as’alukal-hudā wat-tuqā wal-‘afāfa wal-ghinā.',
    arti: 'Ya Allah, sesungguhnya aku memohon kepada-Mu petunjuk, ketakwaan, penjagaan kehormatan diri, dan kecukupan.',
  },
];

export const DOA_ROKOK: Doa[] = [
  {
    title: 'QS. Al-Baqarah: 195 (penggalan)', use: 'Menjaga diri dari kebinasaan',
    arab: 'وَلَا تُلْقُوا بِأَيْدِيكُمْ إِلَى التَّهْلُكَةِ',
    latin: 'Wa lā tulqū bi’aidīkum ilat-tahlukah.',
    arti: 'Dan janganlah kamu jatuhkan dirimu sendiri ke dalam kebinasaan.',
  },
  TENANG,
  SUNGGUH,
  {
    title: 'Doa (HR. Abu Dawud dan An-Nasa’i)', use: 'Meminta pertolongan Allah',
    arab: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    latin: 'Allāhumma a‘innī ‘alā dzikrika wa syukrika wa husni ‘ibādatik.',
    arti: 'Ya Allah, bantulah aku untuk senantiasa mengingat-Mu, bersyukur kepada-Mu, dan beribadah dengan baik kepada-Mu.',
  },
  {
    title: 'Doa pribadi', use: 'Susunan sendiri, bukan doa yang diriwayatkan dalam hadis',
    arab: 'اللَّهُمَّ قَوِّنِي عَلَى تَرْكِ التَّدْخِينِ وَاحْفَظْ صِحَّتِي وَأَبْعِدْنِي عَمَّا يَضُرُّنِي',
    latin: 'Allāhumma qawwinī ‘alā tarkit-tadkhīn, wahfazh shihhatī, wa ab‘idnī ‘ammā yadhurrunī.',
    arti: 'Ya Allah, kuatkanlah aku untuk meninggalkan rokok, jagalah kesehatanku, dan jauhkanlah aku dari segala sesuatu yang membahayakanku.',
  },
];

export const DOA_JUDOL: Doa[] = [
  {
    title: 'QS. Al-Ma’idah: 90', use: 'Larangan berjudi',
    arab: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِنَّمَا الْخَمْرُ وَالْمَيْسِرُ وَالْأَنْصَابُ وَالْأَزْلَامُ رِجْسٌ مِنْ عَمَلِ الشَّيْطَانِ فَاجْتَنِبُوهُ لَعَلَّكُمْ تُفْلِحُونَ',
    latin: 'Yā ayyuhal-ladzīna āmanū innamal-khamru wal-maisiru wal-anshābu wal-azlāmu rijsum min ‘amalisy-syaithāni fajtanibūhu la‘allakum tuflihūn.',
    arti: 'Wahai orang-orang yang beriman! Sesungguhnya minuman keras, berjudi, berkurban untuk berhala, dan mengundi nasib dengan anak panah adalah perbuatan keji dan termasuk perbuatan setan. Maka jauhilah perbuatan-perbuatan itu agar kamu beruntung.',
  },
  {
    title: 'QS. Al-Baqarah: 219 (penggalan)', use: 'Keburukan judi',
    arab: 'يَسْأَلُونَكَ عَنِ الْخَمْرِ وَالْمَيْسِرِ قُلْ فِيهِمَا إِثْمٌ كَبِيرٌ وَمَنَافِعُ لِلنَّاسِ وَإِثْمُهُمَا أَكْبَرُ مِنْ نَفْعِهِمَا',
    latin: 'Yas’alūnaka ‘anil-khamri wal-maisir. Qul fīhimā itsmun kabīruw wa manāfi‘u lin-nāsi wa itsmuhumā akbaru min naf‘ihimā.',
    arti: 'Mereka bertanya kepadamu tentang minuman keras dan judi. Katakanlah, ‘Pada keduanya terdapat dosa besar dan beberapa manfaat bagi manusia. Tetapi dosanya lebih besar daripada manfaatnya.’',
  },
  {
    title: 'QS. Az-Zumar: 53 (penggalan)', use: 'Jangan putus asa untuk bertobat',
    arab: 'لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ',
    latin: 'Lā taqnathū mir rahmatillāh.',
    arti: 'Janganlah kamu berputus asa dari rahmat Allah.',
  },
  SUNGGUH,
  {
    title: 'Doa (HR. Tirmidzi no. 3563)', use: 'Ketika ingin bermain slot',
    arab: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
    latin: 'Allāhummakfinī bihalālika ‘an harāmika, wa aghninī bifadhlika ‘amman siwāk.',
    arti: 'Ya Allah, cukupkanlah aku dengan rezeki-Mu yang halal sehingga aku terhindar dari yang haram, dan kayakanlah aku dengan karunia-Mu sehingga aku tidak bergantung kepada selain-Mu.',
  },
];
