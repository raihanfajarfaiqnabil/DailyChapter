import { ask } from '../components/Dialog';
import { AiEntry } from '../components/AiEntry';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { toast } from '../components/Toaster';
import { byCategory, CATEGORIES, monthEntries, parseAmount, rupiah, totals } from '../lib/daily';
import { addDays, format } from '../lib/date';
import { addExpense, removeExpense, setBudget } from '../lib/store';
import type { Data } from '../lib/types';

export function Money({ data, today }: { data: Data; today: string }) {
  const [type, setType] = useState<'out' | 'in'>('out');
  const [cat, setCat] = useState('');
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [date, setDate] = useState(today);
  const [limit, setLimit] = useState('');
  const [view, setView] = useState(today.slice(0, 7));
  const list = monthEntries(data, `${view}-01`);
  const month = totals(list.map(([, e]) => e));
  const all = totals(Object.values(data.money ?? {}));
  const budget = data.budget?.amount ?? 0;
  const cats = byCategory(list.map(([, e]) => e), type);
  const shift = (step: number) => setView(addDays(`${view}-15`, step * 30).slice(0, 7));

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Keuangan</h1></header>
      <AiEntry topic="uang" title="Catat dari struk dengan AI" hint="Kirim foto struk, atau ketik misalnya: makan 15 ribu" />

      <section className="card money-total">
        <nav className="month-nav" aria-label="Pilih bulan">
          <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya"><ChevronLeft size={20} /></button>
          <b>{format(`${view}-01`, { month: 'long', year: 'numeric' })}</b>
          <button onClick={() => shift(1)} disabled={view >= today.slice(0, 7)} aria-label="Bulan berikutnya"><ChevronRight size={20} /></button>
        </nav>
        <small>Saldo semua catatan</small>
        <strong>{rupiah(all.in - all.out)}</strong>
        <div className="flows">
          <div className="in"><small>Masuk bulan ini</small><b>{rupiah(month.in)}</b></div>
          <div className="out"><small>Keluar bulan ini</small><b>{rupiah(month.out)}</b></div>
        </div>
        {budget > 0 && (
          <>
            <div className={`bar ${month.out > budget ? 'over' : ''}`}><i style={{ width: `${Math.min(100, (month.out / budget) * 100)}%` }} /></div>
            <p className="muted">{month.out > budget ? `Lewat ${rupiah(month.out - budget)} dari batas` : `Sisa jatah ${rupiah(budget - month.out)}`} ({rupiah(budget)})</p>
          </>
        )}
      </section>

      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const value = parseAmount(amount);
        if (!value) return toast('Jumlahnya belum terbaca. Contoh: 25000, 25rb, 1,5jt.');
        const chosen = cat || 'Lainnya';
        const when = date && date <= today ? date : today;
        addExpense(value, label.trim() || chosen, when, { cat: chosen, ...(type === 'in' && { type }) });
        setView(when.slice(0, 7));
        setAmount('');
        setLabel('');
        toast(`${type === 'in' ? 'Pemasukan' : 'Pengeluaran'} ${rupiah(value)} dicatat.`);
      }}>
        <div className="segmented" role="group" aria-label="Jenis">
          <button type="button" aria-pressed={type === 'out'} onClick={() => { setType('out'); setCat(''); }}>Pengeluaran</button>
          <button type="button" aria-pressed={type === 'in'} onClick={() => { setType('in'); setCat(''); }}>Pemasukan</button>
        </div>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Jumlah, mis. 25rb" aria-label="Jumlah" />
        <div className="chips" role="group" aria-label="Kategori">
          {CATEGORIES[type].map((c) => <button type="button" key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} placeholder="Keterangan (boleh kosong)" aria-label="Keterangan" />
        <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Tanggal" />
        <button className="primary">Catat</button>
      </form>

      {cats.length > 0 && (
        <section className="card cats">
          <h2>{type === 'in' ? 'Sumber pemasukan' : 'Belanja per kategori'}</h2>
          {cats.map(([name, sum]) => (
            <div key={name}>
              <span>{name}</span><b>{rupiah(sum)}</b>
              <span className="bar"><i style={{ width: `${(sum / cats[0][1]) * 100}%` }} /></span>
            </div>
          ))}
        </section>
      )}

      {list.length > 0 ? (
        <ul className="card expenses">
          {list.map(([id, e]) => (
            <li key={id}>
              <span>{e.label}<small>{format(e.date, { day: 'numeric', month: 'short' })}{e.cat && e.cat !== e.label ? `, ${e.cat}` : ''}</small></span>
              <b className={e.type === 'in' ? 'plus' : ''}>{e.type === 'in' ? '+' : '-'}{rupiah(e.amount)}</b>
              <button className="drop" aria-label={`Hapus ${e.label} ${rupiah(e.amount)}`} onClick={() => void ask(`Hapus ${e.label} ${rupiah(e.amount)}?`, { ok: 'Hapus', danger: true }).then((ok) => ok && removeExpense(id))}><X size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Belum ada catatan di bulan ini.</p>}

      <form className="card budget-form" onSubmit={(e) => {
        e.preventDefault();
        const value = limit.trim() === '0' ? 0 : parseAmount(limit);
        if (value === null) return toast('Batasnya belum terbaca. Contoh: 2jt.');
        setBudget(value);
        setLimit('');
        toast(value ? `Batas bulanan ${rupiah(value)}.` : 'Batas bulanan dihapus.');
      }}>
        <input value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="Batas belanja bulanan, mis. 2jt" aria-label="Batas bulanan" />
        <button className="secondary">Simpan batas</button>
      </form>
    </div>
  );
}
