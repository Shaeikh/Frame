"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container section">
      <div className="empty">
        <h1>That page did not load.</h1>
        <p>
          The database query failed or the server stopped. Try again. If it keeps happening, check
          that MySQL is running and the catalogue has been seeded.
        </p>
        <button className="btn btn--primary" type="button" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
