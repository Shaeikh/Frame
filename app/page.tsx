import Image from "next/image";
import type { CSSProperties } from "react";
import Link from "next/link";
import { getCurrentUser } from "./auth";
import { EmptyState } from "./components/EmptyState";
import { MovieCard } from "./components/MovieCard";
import { Poster } from "./components/Poster";
import { Rail } from "./components/Rail";
import { ScoreRing } from "./components/ScoreRing";
import {
  getFeaturedMovie,
  getGenreShortcuts,
  getTopRatedMovies,
  getTrendingMovies,
} from "@/db/queries";
import { backdropUrl } from "./images";
import { formatRuntime, formatScore, formatYear, shorten } from "./format";

export default async function HomePage() {
  const [featured, trending, topRated, genres, user] = await Promise.all([
    getFeaturedMovie(),
    getTrendingMovies(12),
    getTopRatedMovies(8),
    getGenreShortcuts(8),
    getCurrentUser(),
  ]);

  if (!featured) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            title="The library is empty."
            action={
              <Link className="btn btn--secondary" href="/browse">
                Try the catalogue
              </Link>
            }
          >
            Run <code>npm run db:seed</code> to import films from TMDB, then reload this page.
          </EmptyState>
        </div>
      </section>
    );
  }

  const backdrop = backdropUrl(featured.backdrop_path);
  const genreLine = featured.genres ?? "Genre not listed";

  return (
    <>
      <section className="hero">
        <div className="hero__field">
          {backdrop ? (
            <Image
              src={backdrop}
              alt=""
              fill
              preload
              sizes="100vw"
            />
          ) : (
            <div className="hero__fallback" />
          )}
          <div className="hero__tone" aria-hidden="true" />
        </div>

        <div className="container">
          <div className="hero__content">
            <div className="hero__main">
              <h1 aria-label={featured.title}>
                {featured.title.split(" ").map((word, index) => (
                  <span
                    className="hero__word"
                    style={{ "--w": index } as CSSProperties}
                    aria-hidden="true"
                    key={`${word}-${index}`}
                  >
                    {word}
                  </span>
                ))}
              </h1>
              <ul className="meta-row">
                <li>{formatYear(featured.release_year)}</li>
                <li>{formatRuntime(featured.runtime)}</li>
                <li>{genreLine}</li>
              </ul>
              <p className="hero__overview">{shorten(featured.overview, 120)}</p>
              <div className="hero__actions">
                <Link className="btn btn--primary" href={`/movies/${featured.id}`}>
                  Open the film
                </Link>
                <Link className="btn btn--secondary" href="/browse">
                  Browse all films
                </Link>
              </div>
            </div>

            <div className="hero__aside">
              <div className="hero__score">
                <ScoreRing score={Number(featured.vote_average)} large />
                <span className="hero__score-unit">
                  TMDB rating from {Number(featured.vote_count).toLocaleString("en-US")} votes
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--loose">
        <div className="container">
          <Rail
            title="Trending this week"
            note="The films the library is reaching for right now."
            label="Trending films"
          >
            {trending.map((movie) => (
              <div role="listitem" key={movie.id}>
                <MovieCard movie={movie} />
              </div>
            ))}
          </Rail>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {[0, 1].map((copy) => (
            <ul key={copy}>
              {[...genres, ...genres].map((genre, index) => (
                <li key={`${genre.id}-${index}`}>
                  <span>{genre.name}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
                  </svg>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section className="section section--tight">
        <div className="container">
          <div className="section__head" data-reveal>
            <h2>Top rated</h2>
            <p>High scores, with enough votes behind them to count.</p>
          </div>

          <ol className="ranked">
            {topRated.map((movie, index) => (
              <li
                key={movie.id}
                data-reveal="left"
                style={{ "--i": index } as CSSProperties}
              >
                <Link className="ranked__row" href={`/movies/${movie.id}`}>
                  <span className="ranked__rank">{index + 1}</span>
                  <span className="ranked__thumb" aria-hidden="true">
                    <Poster movie={movie} sizes="64px" />
                  </span>
                  <span>
                    <span className="ranked__title">{movie.title}</span>
                    <span className="ranked__meta">
                      {[
                        formatYear(movie.release_year),
                        formatRuntime(movie.runtime),
                        movie.genres?.split(", ")[0],
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </span>
                  <span className="ranked__score">{formatScore(movie.vote_average)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head" data-reveal>
            <h2>Browse by genre</h2>
            <p>Shortcuts into the catalogue, with a real count in each.</p>
          </div>

          <div className="genre-board">
            {genres.map((genre, index) => (
              <Link
                className={`genre-tile${index === 0 ? " genre-tile--lead" : ""}`}
                href={`/browse?genre=${genre.id}`}
                key={genre.id}
                data-reveal="scale"
                style={{ "--i": index } as CSSProperties}
              >
                <span className="genre-tile__name">{genre.name}</span>
                <span className="genre-tile__count">
                  {genre.movie_count} {genre.movie_count === 1 ? "film" : "films"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="container" data-reveal>
          <div className="band__grid">
            <h2>
              {user
                ? "Your ratings have already drawn a map."
                : "A list that learns what you like."}
            </h2>
            <div className="band__side">
              <p className="label">
                {user
                  ? "Recommendations match the genres behind your highest scores, then sort by rating."
                  : "Rate three films and the recommendation query has something real to work with."}
              </p>
              <Link className="btn btn--secondary" href={user ? "/for-you" : "/signup"}>
                {user ? "See what it picks" : "Create an account"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
