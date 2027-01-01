/** Si Bab: buku kalender kecil, sama dengan yang ada di layar blokir Android. */
export function Mascot({ size = 110 }: { size?: number }) {
  return (
    <svg className="mascot" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <rect x="30" y="36" width="140" height="144" rx="34" fill="#fff8ee" stroke="#f0d9bc" strokeWidth="3" />
      <path d="M30 82V70a34 34 0 0 1 34-34h72a34 34 0 0 1 34 34v12Z" fill="#ff7a3d" />
      <rect x="62" y="20" width="14" height="32" rx="7" fill="#ffd6aa" /><rect x="124" y="20" width="14" height="32" rx="7" fill="#ffd6aa" />
      <g fill="none" stroke="#221a2e" strokeWidth="6" strokeLinecap="round"><path d="M62 112q12-14 24 0M114 112q12-14 24 0M88 140q12 12 24 0" /></g>
      <g fill="#ff8c96" opacity=".5"><ellipse cx="60" cy="131" rx="12" ry="7" /><ellipse cx="140" cy="131" rx="12" ry="7" /></g>
      <circle cx="30" cy="140" r="16" fill="#ffd6aa" /><circle cx="170" cy="112" r="16" fill="#ffd6aa" />
    </svg>
  );
}
