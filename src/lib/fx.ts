/** Efek perayaan kecil di atas seluruh halaman; dimatikan bila pengguna memilih gerak minimal. */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let last = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('pointerdown', (e) => (last = { x: e.clientX, y: e.clientY }), { capture: true, passive: true });

const COLORS = ['#ff7a3d', '#ffc53d', '#3b6bff', '#c22d72', '#3d9a3a', '#7a5cff'];

const piece = (x: number, y: number, frames: Keyframe[], duration: number, set: (el: HTMLElement) => void) => {
  const el = document.createElement('i');
  el.className = 'fx';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.setAttribute('aria-hidden', 'true');
  set(el);
  document.body.append(el);
  el.animate(frames, { duration, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = () => el.remove();
};

/** Ledakan serpihan dari titik ketukan terakhir, dengan teks poin melayang. */
export const burst = (label?: string, count = 22) => {
  if (calm()) return;
  const { x, y } = last;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const far = 50 + ((i * 37) % 60);
    piece(x, y, [
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far + 50}px) scale(.3) rotate(${i * 90}deg)`, opacity: 0 },
    ], 800, (el) => (el.style.background = COLORS[i % COLORS.length]));
  }
  if (label) piece(x, y, [
    { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%,-190%) scale(1.15)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%,-330%) scale(1)', opacity: 0 },
  ], 1100, (el) => {
    el.className = 'fx fx-label';
    el.textContent = label;
  });
  navigator.vibrate?.(25);
};
