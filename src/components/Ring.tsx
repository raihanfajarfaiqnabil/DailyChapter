export function Ring({ value, label }: { value: number; label: string }) {
  const c = 2 * Math.PI * 34;
  return (
    <div className="ring" role="img" aria-label={label}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" />
        <circle className="value" cx="40" cy="40" r="34" strokeDasharray={c} strokeDashoffset={c * (1 - value)} opacity={value ? 1 : 0} />
      </svg>
      <b>{Math.round(value * 100)}<small>%</small></b>
    </div>
  );
}
