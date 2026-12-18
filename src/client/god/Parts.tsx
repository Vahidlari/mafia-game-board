// A plan string that joins facts with a middle dot, shown as separate spans with a ruled gap: next to a Persian
// digit the dot reads as a zero.
export function Parts({ parts }: { parts: string | (string | null | undefined)[] }) {
  const list = (typeof parts === 'string' ? parts.split(' · ') : parts).filter(Boolean);
  return (
    <span className="parts">
      {list.map((part, i) => (
        <span key={i}>{part}</span>
      ))}
    </span>
  );
}
