import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "../../auth";
import { MovieCard } from "../../components/MovieCard";
import { Poster } from "../../components/Poster";
import { ScoreRing } from "../../components/ScoreRing";
import { RatingForm } from "../../components/RatingForm";
import { SubmitButton } from "../../components/SubmitButton";
import { toggleWatchlistAction } from "../../actions";
import {
  getMovieById,
  getRatingForUser,
  getSimilarMovies,
  isInWatchlist,
} from "@/db/queries";
import { backdropUrl } from "../../images";
import { formatRuntime, formatScore, formatYear, shorten } from "../../format";

type MoviePageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovieById(Number(id));
  if (!movie) return { title: "Film not found" };

  return {
    title: movie.title,
    description: shorten(movie.overview, 150),
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0) notFound();

  const [movie, similar, user] = await Promise.all([
    getMovieById(movieId),
    getSimilarMovies(movieId, 6),
    getCurrentUser(),
  ]);

  if (!movie) notFound();

  const [myRating, saved] = user
    ? await Promise.all([getRatingForUser(user.id, movie.id), isInWatchlist(user.id, movie.id)])
    : [null, false];

  const backdrop = backdropUrl(movie.backdrop_path);
  const genreLine = movie.genres ? movie.genres.replaceAll(", ", ", ") : "Genre not listed";
  const memberScore =
    movie.user_rating_count && Number(movie.user_rating_count) > 0
      ? `${formatScore(movie.user_score)} out of 10 from ${Number(movie.user_rating_count)} member ${
          Number(movie.user_rating_count) === 1 ? "rating" : "ratings"
        }`
      : "No member ratings yet";

  return (
    <>
      <div className="detail">
        {backdrop ? (
          <div className="detail__backdrop" aria-hidden="true">
            <Image src={backdrop} alt="" fill preload sizes="100vw" />
          </div>
        ) : null}
        <div className="container detail__grid">
          <div className="detail__poster">
            <Poster movie={movie} size="w500" preload />
          </div>

          <div className="detail__body">
            <div className="detail__titlebar">
              <Link className="detail__back" href="/browse">
                <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                All films
              </Link>
              <h1>{movie.title}</h1>
              <ul className="meta-row">
                <li>{formatYear(movie.release_year)}</li>
                <li>{formatRuntime(movie.runtime)}</li>
                <li>{genreLine}</li>
              </ul>
            </div>

            <p className="detail__overview">{movie.overview}</p>

            <div className="detail__score">
              <ScoreRing
                score={Number(movie.vote_average)}
                label={`TMDB score ${formatScore(movie.vote_average)} out of 10`}
              />
              <p>
                TMDB rating from {Number(movie.vote_count).toLocaleString("en-US")} votes.{" "}
                {memberScore}.
              </p>
            </div>

            {user ? (
              <div className="action-row">
                <form action={toggleWatchlistAction}>
                  <input type="hidden" name="movieId" value={movie.id} />
                  <input type="hidden" name="returnTo" value={`/movies/${movie.id}`} />
                  <SubmitButton
                    className={saved ? "btn btn--secondary btn--saved" : "btn btn--secondary"}
                    pendingLabel="Updating your list…"
                  >
                    <svg
                      className="icon"
                      viewBox="0 0 24 24"
                      fill={saved ? "currentColor" : "none"}
                      aria-hidden="true"
                    >
                      <path
                        d="M7 4h10v16l-5-3.5L7 20V4Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {saved ? "In your watchlist" : "Add to watchlist"}
                  </SubmitButton>
                </form>
              </div>
            ) : (
              <p className="detail__signin">
                <Link
                  className="text-link"
                  href={`/login?next=${encodeURIComponent(`/movies/${movie.id}`)}`}
                >
                  Sign in
                </Link>{" "}
                to rate this film or save it to your watchlist.
              </p>
            )}

            {user ? <RatingForm movieId={movie.id} current={myRating} /> : null}

            <dl className="facts">
              <div>
                <dt>Released</dt>
                <dd>{formatYear(movie.release_year)}</dd>
              </div>
              <div>
                <dt>Runtime</dt>
                <dd>{formatRuntime(movie.runtime)}</dd>
              </div>
              <div>
                <dt>TMDB score</dt>
                <dd>
                  {formatScore(movie.vote_average)} out of 10 from{" "}
                  {Number(movie.vote_count).toLocaleString("en-US")} votes
                </dd>
              </div>
              <div>
                <dt>Member average</dt>
                <dd>{memberScore}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <section className="section section--tight">
        <div className="container">
          <div className="section__head" data-reveal>
            <h2>Similar films</h2>
            <p>Ranked by the number of genres they share with this one.</p>
          </div>

          {similar.length > 0 ? (
            <div className="poster-grid poster-grid--six">
              {similar.map((film, index) => (
                <MovieCard key={film.id} movie={film} index={index} />
              ))}
            </div>
          ) : (
            <p className="label">No films share a genre with this one yet.</p>
          )}
        </div>
      </section>
    </>
  );
}
