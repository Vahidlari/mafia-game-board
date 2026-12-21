// Theme A's wax seal, drawn here (original): the card back's fallback and the waiting scenes' mark.
export function Seal() {
  return (
    <svg className="a-seal" viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="60" cy="60" r="46" />
        <circle cx="60" cy="60" r="34" strokeDasharray="3 6" />
        <path d="M60 36 L66 54 L84 60 L66 66 L60 84 L54 66 L36 60 L54 54 Z" />
      </g>
    </svg>
  );
}

/** A lamp and its cone, the mark of the waiting scenes. */
export function Lamp() {
  return (
    <svg className="a-lamp" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M40 22 H80 L98 78 H22 Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.5" />
      <path d="M60 10 V22" stroke="currentColor" strokeWidth="2.5" />
      <path d="M30 80 L14 112 H106 L90 80" fill="currentColor" fillOpacity="0.06" />
    </svg>
  );
}
