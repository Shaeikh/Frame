export default function Loading() {
  return (
    <div className="container loading" aria-busy="true" aria-live="polite">
      <p className="label">Loading films…</p>
      <div className="skeleton skeleton--title" aria-hidden="true" />
      <div className="loading__grid" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((item) => (
          <div className="skeleton skeleton--poster" key={item} />
        ))}
      </div>
    </div>
  );
}
