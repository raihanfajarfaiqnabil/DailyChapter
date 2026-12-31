import { Ban, CalendarClock, Camera, CircleHelp, CigaretteOff, Share2, ListChecks, MoonStar, ShieldCheck, Timer, Trophy, Wallet } from 'lucide-react';

const ITEMS = [
  ['blokir', 'Blokir', Ban], ['ibadah', 'Ibadah', MoonStar], ['pmo', 'Stop PMO', ShieldCheck], ['rokok', 'Stop Merokok', CigaretteOff], ['kebiasaan', 'Kebiasaan', ListChecks],
  ['jadwal', 'Jadwal', CalendarClock], ['fokus', 'Timer fokus', Timer], ['uang', 'Keuangan', Wallet],
  ['produk', 'Scan produk', Camera], ['peringkat', 'Peringkat', Trophy],
  ['bagikan', 'Bagikan', Share2], ['bantuan', 'Bantuan', CircleHelp],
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
