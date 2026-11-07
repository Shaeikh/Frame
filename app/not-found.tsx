import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section">
      <div className="empty">
        <h1>That page is not here.</h1>
        <p>The link may be old, or the film may have left the catalogue.</p>
        <Link className="btn btn--secondary" href="/browse">
          Browse the catalogue
        </Link>
      </div>
    </div>
  );
}
