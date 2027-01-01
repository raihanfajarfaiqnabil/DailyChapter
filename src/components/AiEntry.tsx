import { Sparkles } from 'lucide-react';

export const HINT = 'dailychapter:ai-minta';
export const TOPIC = 'dailychapter:ai-topik';

/** Pintu ke DailyChapter AI dari halaman fitur, membawa topik yang sedang dibahas. */
export const AiEntry = ({ title, hint, topic, sub = 'Foto atau ketik, AI yang mengisikan' }: { title: string; hint: string; topic: string; sub?: string }) => (
  <a className="scan-link ai-entry" href="#/ai" onClick={() => { sessionStorage.setItem(HINT, hint); sessionStorage.setItem(TOPIC, topic); }}>
    <Sparkles size={20} /><span><strong>{title}</strong><small>{sub}</small></span>
  </a>
);
