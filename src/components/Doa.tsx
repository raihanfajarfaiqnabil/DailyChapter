const DOA = [
  {
    title: 'QS. Ar-Ra’d: 28 (penggalan akhir)', use: 'Untuk menenangkan hati',
    arab: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    latin: 'Alā bidzikrillāhi tathma’innul-qulūb.',
    arti: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.',
  },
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

export function Doa() {
  return (
    <section className="card doa" aria-label="Ayat dan doa">
      <h2>Ayat dan doa</h2>
      {DOA.map((d) => (
        <article key={d.title}>
          <h3>{d.title}</h3>
          <small>{d.use}</small>
          <p className="arab" lang="ar" dir="rtl">{d.arab}</p>
          <p><em>{d.latin}</em></p>
          <p>“{d.arti}”</p>
        </article>
      ))}
      <article>
        <h3>Doa dengan bahasa sendiri</h3>
        <p>“Ya Allah, kuatkanlah diriku dalam mengendalikan hawa nafsu. Jauhkan aku dari pornografi dan perbuatan yang Engkau larang. Bersihkan pikiranku, jaga pandanganku, dan teguhkan hatiku agar tidak kembali pada kebiasaan buruk.”</p>
      </article>
    </section>
  );
}
