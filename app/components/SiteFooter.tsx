import Link from "next/link";
import { logOutAction } from "../actions";
import { getCurrentUser } from "../auth";
import { Logo } from "./Logo";

export async function SiteFooter() {
  const user = await getCurrentUser();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top" data-reveal>
          <div className="footer__brand">
            <Link className="footer__logo" href="/" aria-label="Frame, home">
              <Logo />
            </Link>
            <p>Every film is a door. Rate what you watch, and the list learns what you like.</p>
          </div>

          <nav className="footer__nav" aria-label="Footer">
            <div className="footer__col">
              <h2 className="footer__col-title">Explore</h2>
              <ul>
                <li>
                  <Link href="/browse">Browse the library</Link>
                </li>
                <li>
                  <Link href="/for-you">Your recommendations</Link>
                </li>
              </ul>
            </div>

            <div className="footer__col">
              <h2 className="footer__col-title">{user ? user.display_name : "You"}</h2>
              <ul>
                <li>
                  <Link href="/watchlist">Your watchlist</Link>
                </li>
                {user ? (
                  <li>
                    <form action={logOutAction}>
                      <button className="footer__link-btn" type="submit">
                        Sign out
                      </button>
                    </form>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link href="/login">Sign in</Link>
                    </li>
                    <li>
                      <Link href="/signup">Create an account</Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </nav>
        </div>

        <div className="footer__bottom">
          <div className="footer__legal">
            <p>Frame is a university database design project.</p>
            <p className="footer__credit">
              Film data and images from{" "}
              <a
                className="text-link"
                href="https://www.themoviedb.org"
                rel="noreferrer"
                target="_blank"
              >
                TMDB
              </a>
              . This product uses the TMDB API but is not endorsed or certified by TMDB.
            </p>
          </div>
          <a className="btn btn--secondary btn--small footer__top-link" href="#top">
            Back to top
            <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 19V6m0 0-5 5m5-5 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>

        <div className="footer__mark" aria-hidden="true">
          Frame
        </div>
      </div>
    </footer>
  );
}
