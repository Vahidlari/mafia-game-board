// The eight-point star of theme B, drawn here (original).
export function Star() {
  return (
    <svg className="b-star" viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.5">
        <rect x="30" y="30" width="60" height="60" />
        <rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)" />
        <circle cx="60" cy="60" r="14" />
      </g>
    </svg>
  );
}
