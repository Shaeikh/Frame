import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { requireUser } from "../auth";
import { EmptyState } from "../components/EmptyState";
import { MovieCard } from "../components/MovieCard";
import {
  getRecommendationsForUser,
  getUserGenreProfile,
  getUserRecentRatings,
} from "@/db/queries";

export const metadata: Metadata = {
  title: "For You",
  description: "Film recommendations built from the genres behind your highest ratings.",
};

export default async function ForYouPage() {
  const user = await requireUser("/for-you");
  const [recommendations, profile, recent] = await Promise.all([
    getRecommendationsForUser(user.id, 18),
    getUserGenreProfile(user.id, 5),
    getUserRecentRatings(user.id, 5),
  ]);

  return (
    <div className="container you">
      <div className="page-head">
        <h1>Chosen from your ratings</h1>
        <p className="lead">
          Matched on the genres you score 7 and above, minus the films you have already rated.
        </p>
      </div>

      {profile.length === 0 ? (
        <EmptyState
          title="No ratings yet."
          action={
            <Link className="btn btn--secondary" href="/browse">
              Find a film to rate
            </Link>
          }
        >
          Rate films you have seen with a score of 7 or more. The recommendation query reads those
          genres and fills this page.
        </EmptyState>
      ) : (
        <div className="you__grid">
          <aside className="you__aside">
            <section>
              <h2>Your taste</h2>
              <div className="taste">
                {profile.map((genre) => (
                  <div className="taste__row" key={genre.id}>
                    <span className="taste__name">{genre.name}</span>
                    <span className="taste__value">
                      {genre.rated_count} rated, avg {genre.avg_score}
                    </span>
                    <span className="taste__bar" aria-hidden="true">
                      <span style={{ "--v": Math.min(Number(genre.avg_score) / 10, 1) } as CSSProperties} />
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {recent.length > 0 ? (
              <section>
                <h3>Lately rated</h3>
                <div className="recent">
                  {recent.map((rating) => (
                    <Link className="recent__row" href={`/movies/${rating.id}`} key={rating.id}>
                      <span>{rating.title}</span>
                      <span>{rating.score} / 10</span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>

          <div className="you__main">
            <div className="section__head">
              <h2>Recommended for you</h2>
              <p>Sorted by how many of your genres they match, then by score.</p>
            </div>

            {recommendations.length > 0 ? (
              <div className="poster-grid poster-grid--three">
                {recommendations.map((movie, index) => (
                  <MovieCard key={movie.id} movie={movie} index={index} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Nothing new to suggest yet."
                action={
                  <Link className="btn btn--secondary" href="/browse">
                    Browse the catalogue
                  </Link>
                }
              >
                You have rated every film that matches your favourite genres. Try another corner
                of the catalogue.
              </EmptyState>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
