import type { Doa as Item } from '../lib/doa';

export function Doa({ list, own }: { list: Item[]; own?: string }) {
  return (
    <section className="card doa" aria-label="Ayat dan doa">
      <h2>Ayat dan doa</h2>
      {list.map((d) => (
        <article key={d.title}>
          <h3>{d.title}</h3>
          <small>{d.use}</small>
          <p className="arab" lang="ar" dir="rtl">{d.arab}</p>
          <p><em>{d.latin}</em></p>
          <p>“{d.arti}”</p>
        </article>
      ))}
      {own && (
        <article>
          <h3>{own.startsWith('Ya Allah') ? 'Doa dengan bahasa sendiri' : 'Pegangan untukmu'}</h3>
          <p>“{own}”</p>
        </article>
      )}
    </section>
  );
}
