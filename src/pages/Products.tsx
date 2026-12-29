import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Images, Trash2 } from 'lucide-react';
import { newHabit } from '../components/HabitForm';
import { toast } from '../components/Toaster';
import { readText } from '../lib/ocr';
import { classify, findRoutine, guessName, mergeSteps, ROUTINES, TYPES, typeById, whenFor, type Product } from '../lib/products';
import { askPermission } from '../lib/reminders';
import { getData, saveHabit } from '../lib/store';

type Item = Product & { id: number; url: string; state: 'baca' | 'selesai' | 'gagal' };

export function Products() {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(0);
  const queue = useRef(Promise.resolve());

  const patch = (id: number, change: Partial<Item>) => setItems((list) => list.map((x) => (x.id === id ? { ...x, ...change } : x)));

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(e.target.files ?? []).slice(0, 12)) {
      const id = ++next.current;
      setItems((list) => [...list, { id, url: URL.createObjectURL(file), name: '', type: '', am: true, pm: true, state: 'baca' }]);
      // Satu per satu agar ponsel tidak kehabisan memori.
      queue.current = queue.current.then(async () => {
        try {
          const text = await readText(file);
          const type = classify(text);
          patch(id, { state: 'selesai', type: type?.id ?? '', name: guessName(text) || type?.label || '', ...whenFor(text, type) });
        } catch {
          patch(id, { state: 'gagal' });
        }
      });
    }
    e.target.value = '';
  };

  const busy = items.some((x) => x.state === 'baca');
  const ready = items.filter((x) => (x.name.trim() || x.type) && (x.am || x.pm));

  const save = () => {
    const made = ROUTINES.flatMap((r) => {
      const products = ready.filter((x) => x[r.key]);
      if (!products.length) return [];
      const old = findRoutine(getData().habits, r.name);
      const base = old ?? newHabit({ name: r.name, icon: r.icon, category: 'Perawatan diri', reminder: r.reminder });
      saveHabit({ ...base, steps: mergeSteps(base.steps ?? [], products) });
      return [r.name];
    });
    void askPermission();
    toast(`${made.join(' dan ')} tersimpan.`);
    location.hash = '#/beranda';
  };

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Scan produk</h1></header>
      <p className="muted">Foto bagian depan kemasan, satu produk per foto, tegak dan cukup terang. Foto dibaca di perangkat ini dan tidak dikirim ke mana pun.</p>

      <div className="buttons">
        <label className="primary pick"><Camera size={18} /> Ambil foto<input type="file" accept="image/*" capture="environment" onChange={pick} /></label>
        <label className="secondary pick"><Images size={18} /> Pilih dari galeri<input type="file" accept="image/*" multiple onChange={pick} /></label>
      </div>

      <ul className="list products" aria-live="polite">
        {items.map((x, i) => (
          <li key={x.id} className="product">
            <img src={x.url} alt={`Foto produk ${i + 1}`} />
            <div>
              {x.state === 'baca' ? <p className="muted">Membaca tulisan di kemasan…</p> : (
                <>
                  <p className={x.type ? 'detected' : 'error'}>
                    {x.type ? typeById(x.type)!.label : x.state === 'gagal' ? 'Foto gagal dibaca. Isi sendiri di bawah.' : 'Jenisnya belum dikenali. Pilih di bawah.'}
                  </p>
                  <select aria-label={`Jenis produk ${i + 1}`} value={x.type}
                    onChange={(e) => { const t = typeById(e.target.value); patch(x.id, { type: e.target.value, am: t?.am ?? true, pm: t?.pm ?? true }); }}>
                    <option value="">Pilih jenis</option>
                    {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  <input aria-label={`Nama produk ${i + 1}`} placeholder="Nama produk" maxLength={60} value={x.name} onChange={(e) => patch(x.id, { name: e.target.value })} />
                  <div className="when">
                    <button type="button" aria-pressed={x.am} onClick={() => patch(x.id, { am: !x.am })}>Pagi</button>
                    <button type="button" aria-pressed={x.pm} onClick={() => patch(x.id, { pm: !x.pm })}>Malam</button>
                    <button type="button" className="icon-btn" aria-label={`Hapus produk ${i + 1}`} onClick={() => setItems(items.filter((y) => y.id !== x.id))}><Trash2 size={18} /></button>
                  </div>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {ready.length > 0 && (
        <>
          <div className="buttons"><button className="primary" disabled={busy} onClick={save}>Buat rutinitas dari {ready.length} produk</button></div>
          <p className="muted">Disusun menurut urutan pemakaian. Bila rutinitas skincare sudah ada, produk ditambahkan ke dalamnya.</p>
        </>
      )}
    </div>
  );
}
