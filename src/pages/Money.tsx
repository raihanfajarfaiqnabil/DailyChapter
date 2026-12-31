import { useState } from 'react';
import { X } from 'lucide-react';
import { toast } from '../components/Toaster';
import { monthExpenses, parseAmount, rupiah } from '../lib/daily';
import { format } from '../lib/date';
import { addExpense, removeExpense, setBudget } from '../lib/store';
import type { Data } from '../lib/types';

export function Money({ data, today }: { data: Data; today: string }) {
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [limit, setLimit] = useState('');
  const list = monthExpenses(data, today);
  const total = list.reduce((sum, [, e]) => sum + e.amount, 0);
  const todayTotal = list.reduce((sum, [, e]) => sum + (e.date === today ? e.amount : 0), 0);
  const budget = data.budget?.amount ?? 0;

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Pengeluaran</h1></header>

      <section className="card money-total">
        <small>{format(today, { month: 'long', year: 'numeric' })}</small>
        <strong>{rupiah(total)}</strong>
        <p className="muted">Hari ini {rupiah(todayTotal)}</p>
        {budget > 0 && (
          <>
            <div className={`bar ${total > budget ? 'over' : ''}`}><i style={{ width: `${Math.min(100, (total / budget) * 100)}%` }} /></div>
            <p className="muted">{total > budget ? `Lewat ${rupiah(total - budget)} dari batas` : `Sisa ${rupiah(budget - total)}`} ({rupiah(budget)})</p>
          </>
        )}
      </section>

      <form className="card money-form" onSubmit={(e) => {
        e.preventDefault();
        const value = parseAmount(amount);
        if (!value) return toast('Jumlahnya belum terbaca. Contoh: 25000, 25rb, 1,5jt.');
        addExpense(value, label.trim() || 'Lain-lain', today);
        setAmount('');
        setLabel('');
      }}>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="text" placeholder="Jumlah, mis. 25rb" aria-label="Jumlah" />
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} placeholder="Untuk apa? mis. makan siang" aria-label="Keterangan" />
        <button className="primary">Catat</button>
      </form>

      {list.length > 0 ? (
        <ul className="card expenses">
          {list.map(([id, e]) => (
            <li key={id}>
              <span>{e.label}<small>{format(e.date, { day: 'numeric', month: 'short' })}</small></span>
              <b>{rupiah(e.amount)}</b>
              <button className="drop" aria-label={`Hapus ${e.label} ${rupiah(e.amount)}`} onClick={() => removeExpense(id)}><X size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Belum ada catatan bulan ini.</p>}

      <form className="card budget-form" onSubmit={(e) => {
        e.preventDefault();
        const value = limit.trim() === '0' ? 0 : parseAmount(limit);
        if (value === null) return toast('Batasnya belum terbaca. Contoh: 2jt.');
        setBudget(value);
        setLimit('');
        toast(value ? `Batas bulanan ${rupiah(value)}.` : 'Batas bulanan dihapus.');
      }}>
        <input value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="Batas bulanan, mis. 2jt" aria-label="Batas bulanan" />
        <button className="primary">Simpan batas</button>
      </form>
    </div>
  );
}
