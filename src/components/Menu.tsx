import { Ban, BedDouble, BookOpen, UserPlus, CalendarClock, Camera, ChartColumn, CigaretteOff, CircleHelp, Dices, Gift, GraduationCap, ListChecks, MessageCircle, MoonStar, ShieldCheck, Timer, Trophy, Wallet } from 'lucide-react';

const STOP = [['pmo', 'Stop PMO', ShieldCheck], ['rokok', 'Stop Merokok', CigaretteOff], ['judol', 'Stop Judol', Dices]] as const;
const ITEMS = [
  ['pesan', 'Pesan', MessageCircle], ['sekolah', 'Kuliah', GraduationCap], ['ibadah', 'Ibadah', MoonStar], ['yasin', 'Surat Yasin', BookOpen], ['ajak', 'Ajak teman', UserPlus], ['blokir', 'Waktu layar', Ban], ['tidur', 'Jam tidur', BedDouble], ['kebiasaan', 'Kebiasaan', ListChecks],
  ['jadwal', 'Jadwal', CalendarClock], ['fokus', 'Timer fokus', Timer], ['uang', 'Keuangan', Wallet], ['produk', 'Scan produk', Camera],
  ['progres', 'Progres', ChartColumn], ['reward', 'Reward', Gift], ['peringkat', 'Peringkat', Trophy], ['bantuan', 'Bantuan', CircleHelp],
] as const;

const Grid = ({ items, label, cls }: { items: typeof ITEMS | typeof STOP; label: string; cls: string }) => (
  <nav className={`menu ${cls}`} aria-label={label}>
    {items.map(([page, name, Icon], i) => (
      <a key={page} href={`#/${page}`}><span className={`m${i % 5}`}><Icon size={22} /></span>{name}</a>
    ))}
  </nav>
);

export function Menu() {
  return (
    <>
      <Grid items={STOP} label="Menu berhenti" cls="stop" />
      <Grid items={ITEMS} label="Menu fitur" cls="" />
    </>
  );
}
