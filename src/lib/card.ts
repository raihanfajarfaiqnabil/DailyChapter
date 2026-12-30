/** Kartu pencapaian 1080x1350 untuk dibagikan. `t` 0..1 menggerakkan animasinya. */
export interface CardInfo {
  name: string;
  title: string;
  streak: number;
  points: number;
  done: number;
  from: string;
  to: string;
  accent: string;
}

export const SHARE_URL = 'dailychapter.vercel.app/unduh';
const W = 1080;
const H = 1350;
const font = (weight: number, size: number) => `${weight} ${size}px 'Figtree Variable', system-ui, sans-serif`;
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const drawCard = (ctx: CanvasRenderingContext2D, info: CardInfo, logo: HTMLImageElement | null, t: number) => {
  const bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
  bg.addColorStop(0, info.from);
  bg.addColorStop(1, info.to);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Serpihan yang naik pelan.
  for (let i = 0; i < 46; i++) {
    const x = (i * 229) % W;
    const y = (((i * 397) % H) - t * (80 + (i % 5) * 50) + H) % H;
    ctx.globalAlpha = 0.18 + (i % 4) * 0.12;
    ctx.fillStyle = i % 3 ? info.accent : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 4 + (i % 4) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  if (logo) ctx.drawImage(logo, W / 2 - 75, 70, 150, 150);
  ctx.font = font(800, 54);
  ctx.fillText('DailyChapter', W / 2, 290);

  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath();
  ctx.arc(W / 2, 600, 230, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = info.accent;
  ctx.beginPath();
  ctx.arc(W / 2, 600, 230, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease(t * 1.4) * 0.999);
  ctx.stroke();
  ctx.font = font(850, 210);
  ctx.fillText(String(Math.round(info.streak * ease(t * 1.4))), W / 2, 650);
  ctx.font = font(650, 44);
  ctx.fillText('hari beruntun', W / 2, 725);

  ctx.font = font(800, 66);
  ctx.fillText(info.name || 'Aku', W / 2, 935, W - 120);
  ctx.fillStyle = info.accent;
  ctx.font = font(700, 48);
  ctx.fillText(info.title, W / 2, 1005);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(650, 44);
  ctx.fillText(`${Math.round(info.points * ease(t * 1.2))} poin, ${info.done} tugas selesai`, W / 2, 1095);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(110, 1185, W - 220, 100, 50);
  ctx.fill();
  ctx.fillStyle = '#10163a';
  ctx.font = font(750, 40);
  ctx.fillText(`Unduh: ${SHARE_URL}`, W / 2, 1249);
};
