import { Sparkles } from 'lucide-react';

export const HINT = 'dailychapter:ai-minta';

/** Pintu ke DailyChapter AI dari halaman fitur: kirim foto atau ketik, hasilnya masuk ke sini. */
export const AiEntry = ({ title, hint }: { title: string; hint: string }) => (
  <a className="scan-link ai-entry" href="#/ai" onClick={() => sessionStorage.setItem(HINT, hint)}>
    <Sparkles size={20} /><span><strong>{title}</strong><small>Foto atau ketik, AI yang mengisikan</small></span>
  </a>
);
