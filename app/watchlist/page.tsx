import type { Metadata } from "next";
import Link from "next/link";
import { toggleWatchlistAction } from "../actions";
import { requireUser } from "../auth";
import { EmptyState } from "../components/EmptyState";
import { MovieCard } from "../components/MovieCard";
import { SubmitButton } from "../components/SubmitButton";
import { getWatchlistForUser } from "@/db/queries";

export const metadata: Metadata = {
  title: "Watchlist",
  description: "The films you have saved to watch later.",
};

export default async function WatchlistPage() {
  const user = await requireUser("/watchlist");
  const films = await getWatchlistForUser(user.id);

  return (
    <div className="container browse">
      <div className="page-head">
        <h1>Your watchlist</h1>
        <p className="lead">
          {films.length === 0
            ? "Nothing saved yet."
            : `${films.length} ${films.length === 1 ? "film" : "films"} saved to watch later.`}
        </p>
      </div>

      {films.length === 0 ? (
        <EmptyState
          title="Nothing saved yet."
          action={
            <Link className="btn btn--secondary" href="/browse">
              Find something to watch
            </Link>
          }
        >
          Open any film and choose Add to watchlist. It will wait here until you are ready.
        </EmptyState>
      ) : (
        <div className="poster-grid poster-grid--four">
          {films.map((movie, index) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              index={index}
              action={
                <div className="watchlist__action">
                  <span className="label">
                    {movie.my_score ? `You rated ${movie.my_score} / 10` : "Not rated yet"}
                  </span>
                  <form action={toggleWatchlistAction}>
                    <input type="hidden" name="movieId" value={movie.id} />
                    <input type="hidden" name="returnTo" value="/watchlist" />
                    <SubmitButton
                      className="btn btn--quiet btn--small"
                      pendingLabel="Removing…"
                    >
                      Remove
                    </SubmitButton>
                  </form>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
