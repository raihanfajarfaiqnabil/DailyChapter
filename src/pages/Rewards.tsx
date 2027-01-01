import { ask } from '../components/Dialog';
import { useState, type FormEvent } from 'react';
import { Check, Coins, Gift, Lock, Share2, Trash2, Trophy } from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { Jar } from '../components/Jar';
import { toast } from '../components/Toaster';
import { burst } from '../lib/fx';
import { activeTitle, balance, earnedPoints, FRAMES, missions, owns, titles, type Mission } from '../lib/rewards';
import { addReward, buy, claimMission, removeReward, setTitle } from '../lib/store';
import type { Data } from '../lib/types';

/** Yang siap diklaim di atas, yang sudah diklaim di bawah. */
const rank = (a: Mission, b: Mission) => order(a) - order(b) || b.value / b.goal - a.value / a.goal;
const order = (m: Mission) => (m.claimed ? 2 : m.value >= m.goal ? 0 : 1);

const TABS = ['Misi', 'Hadiah', 'Uang', 'Gelar'] as const;

export function Rewards({ data, today }: { data: Data; today: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Misi');
  const [name, setName] = useState('');
  const [cost, setCost] = useState('100');
  const points = balance(data);
  const list = missions(data, today);
  const mine = Object.entries(data.rewards ?? {}).filter(([, r]) => !r.gone).sort(([, a], [, b]) => a.cost - b.cost);
  const history = Object.values(data.buys ?? {}).sort((a, b) => b.at - a.at).slice(0, 5);

  const redeem = async (item: string, label: string, price: number) => {
    if (price > points || !(await ask(`Tukar ${price} poin untuk "${label}"?`, { ok: 'Tukar' }))) return;
    buy(item, label, price);
    burst(`-${price}`);
    toast(`${label} ditukar. Nikmati!`);
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    const price = Math.round(Number(cost));
    if (!name.trim() || !(price > 0)) return;
    addReward(name.trim(), Math.min(price, 100000));
    setName('');
  };

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Reward</h1></header>

      <section className="wallet">
        <span className="coin"><Coins size={34} /></span>
        <div>
          <strong><CountUp value={points} /> poin</strong>
          <small>{activeTitle(data, today)}, total terkumpul {earnedPoints(data)}</small>
        </div>
      </section>
      <div className="shortcuts">
        <a href="#/peringkat"><Trophy size={20} /> Peringkat</a>
        <a href="#/bagikan"><Share2 size={20} /> Bagikan</a>
      </div>

      <div className="segmented" role="group" aria-label="Bagian reward">
        {TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === 'Misi' && (['Hari ini', 'Minggu ini', 'Sekali seumur'] as const).map((group) => (
        <section key={group}>
          <h2>{group} <small>{list.filter((m) => m.group === group && m.claimed).length} dari {list.filter((m) => m.group === group).length} diklaim</small></h2>
          <ul className="list">
            {list.filter((m) => m.group === group).sort(rank).map((m) => (
              <li key={m.key} className={`mission ${m.claimed ? 'claimed' : ''}`}>
                <div>
                  <strong>{m.title}</strong>
                  <span className="bar"><i style={{ width: `${(m.value / m.goal) * 100}%` }} /></span>
                  <small>{m.value} dari {m.goal}, hadiah {m.points} poin</small>
                </div>
                {m.claimed ? <span className="got" aria-label="Sudah diklaim"><Check size={22} /></span>
                  : <button className="primary" disabled={m.value < m.goal} onClick={() => claimMission(m.key, m.points)} aria-label={`Klaim: ${m.title}`}>Klaim</button>}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {tab === 'Hadiah' && (
        <>
          <h2>Hadiah pilihanmu</h2>
          <p className="muted">Tentukan sendiri hadiahnya, misalnya nonton satu film atau jajan favorit.</p>
          <ul className="list">
            {mine.map(([id, r]) => (
              <li key={id} className="mission">
                <Gift size={24} />
                <div><strong>{r.name}</strong><small>{r.cost} poin</small></div>
                <button className="primary" disabled={r.cost > points} onClick={() => redeem(id, r.name, r.cost)} aria-label={`Tukar ${r.name}`}>Tukar</button>
                <button className="icon-btn" onClick={() => removeReward(id)} aria-label={`Hapus ${r.name}`}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
          <form className="reward-form" onSubmit={create}>
            <label>Nama hadiah<input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder="Nonton satu film" /></label>
            <label>Harga (poin)<input type="number" min={1} max={100000} inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} /></label>
            <button className="secondary" type="submit" disabled={!name.trim()}>Tambah hadiah</button>
          </form>

          <h2>Bingkai kartu bagikan</h2>
          <ul className="frames">
            {FRAMES.map((f) => (
              <li key={f.id} style={{ background: `linear-gradient(160deg, ${f.from}, ${f.to})` }}>
                <strong>{f.name}</strong>
                {owns(data, f.id) ? <span><Check size={16} /> Dimiliki</span>
                  : <button disabled={f.cost > points} onClick={() => redeem(f.id, f.name, f.cost)}>Tukar {f.cost}</button>}
              </li>
            ))}
          </ul>

          {history.length > 0 && (
            <>
              <h2>Penukaran terakhir</h2>
              <ul className="list">{history.map((h) => <li key={h.at} className="mission"><div><strong>{h.name}</strong><small>{new Date(h.at).toLocaleDateString('id-ID')}, {h.cost} poin</small></div></li>)}</ul>
            </>
          )}
        </>
      )}

      {tab === 'Uang' && <Jar data={data} today={today} />}

      {tab === 'Gelar' && (
        <ul className="list">
          {titles(data, today).map((t) => {
            const open = t.value >= t.goal;
            const used = activeTitle(data, today) === t.name;
            return (
              <li key={t.id} className={`mission title ${open ? 'open' : ''}`}>
                <span className="seal">{open ? <Trophy size={22} /> : <Lock size={18} />}</span>
                <div><strong>{t.name}</strong><small>{t.hint}{open ? '' : `, ${t.value} dari ${t.goal}`}</small></div>
                {open && <button className="secondary" disabled={used} onClick={() => setTitle(t.id)} aria-label={`Pakai gelar ${t.name}`}>{used ? 'Dipakai' : 'Pakai'}</button>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
