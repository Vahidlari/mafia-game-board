// Theme C's marks, drawn here (original): the rubber stamp and the closed folder.
/** A rubber stamp from a fa.json text; `thump` plays the stamp's fall once (180 ms). */
export function Stamp({ text, className, thump, badge }: { text: string; className?: string; thump?: boolean; badge?: boolean }) {
  return (
    <span className={['c-stamp', thump ? 'c-stamp--thump' : '', className ?? ''].filter(Boolean).join(' ')} data-out-badge={badge ? '' : undefined}>
      {text}
    </span>
  );
}

/** A closed manila folder with its tab: the mark of the waiting scenes and the night. */
export function Folder() {
  return (
    <svg className="c-folder" viewBox="0 0 160 120" aria-hidden="true">
      <path d="M12 26 H62 L72 14 H148 V106 H12 Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 38 H148" stroke="currentColor" strokeWidth="2.5" />
      <path d="M32 62 H128 M32 78 H108" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.6" />
    </svg>
  );
}
