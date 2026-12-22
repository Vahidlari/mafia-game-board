// The night scene: a crescent and a few slow stars, and nothing else.
export function Night() {
  return (
    <div className="b-night b-night--tv" data-screen="night">
      <div className="b-veil" aria-hidden="true" />
      <span className="b-moon" aria-hidden="true" />
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <span key={i} className="b-spark" aria-hidden="true" />
      ))}
    </div>
  );
}
