import { CalendarClock, Camera, ListChecks, MoonStar, Share2, ShieldCheck, Timer, Trophy, Wallet } from 'lucide-react';

const ITEMS = [
  ['ibadah', 'Ibadah', MoonStar], ['pmo', 'Stop PMO', ShieldCheck], ['kebiasaan', 'Kebiasaan', ListChecks],
  ['jadwal', 'Jadwal', CalendarClock], ['fokus', 'Timer fokus', Timer], ['uang', 'Pengeluaran', Wallet],
  ['produk', 'Scan produk', Camera], ['peringkat', 'Peringkat', Trophy], ['bagikan', 'Bagikan', Share2],
] as const;

export function Menu() {
  return (
    <nav className="menu" aria-label="Menu fitur">
      {ITEMS.map(([page, label, Icon], i) => (
        <a key={page} href={`#/${page}`}><span className={`m${i % 5}`}><Icon size={22} /></span>{label}</a>
      ))}
    </nav>
  );
}
