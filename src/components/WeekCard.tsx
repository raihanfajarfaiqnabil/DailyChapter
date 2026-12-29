import { Share } from '@capacitor/share';
import { isNative } from '../lib/native';
import { summaryLines, weekSummary } from '../lib/summary';
import type { Data } from '../lib/types';
import { toast } from './Toaster';

export function WeekCard({ data, today }: { data: Data; today: string }) {
  const lines = summaryLines(weekSummary(data, today));
  const share = async () => {
    const text = `Minggu saya di DailyChapter\n${lines.join('\n')}`;
    try {
      if (isNative) await Share.share({ text });
      else if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Ringkasan disalin.');
      }
    } catch { /* dibatalkan */ }
  };
  return (
    <section className="panel week-card">
      <h2>Ringkasan minggu ini</h2>
      <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <button className="secondary" onClick={share}>Bagikan</button>
    </section>
  );
}
