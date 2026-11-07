import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Movie } from "@/db/queries";
import { formatScore, formatYear } from "../format";
import { Poster } from "./Poster";

type MovieCardProps = {
  movie: Movie;
  action?: ReactNode;
  // Position in its grid: staggers the entrance a few milliseconds apart.
  index?: number;
};

export function MovieCard({ movie, action, index }: MovieCardProps) {
  const firstGenres = movie.genres?.split(", ").slice(0, 2).join(", ");
  // Only the first screenful eases in; later cards just appear as you scroll.
  const reveal = index !== undefined && index < 10;
  const style = reveal ? ({ "--i": index % 6 } as CSSProperties) : undefined;

  return (
    <article
      className="movie-card"
      style={style}
      data-reveal={reveal ? "" : undefined}
    >
      <Link className="movie-card__link" href={`/movies/${movie.id}`}>
        <div className="movie-card__art">
          <Poster movie={movie} />
          <span className="movie-card__score" aria-hidden="true">
            {formatScore(movie.vote_average)}
          </span>
          {firstGenres ? (
            <span className="movie-card__peek" aria-hidden="true">
              <strong>{firstGenres}</strong>
              <span>Open the film</span>
            </span>
          ) : null}
        </div>
        <div className="movie-card__body">
          <span className="movie-card__title">{movie.title}</span>
          <span className="movie-card__meta">
            <span>{formatYear(movie.release_year)}</span>
            <span>{formatScore(movie.vote_average)} / 10</span>
          </span>
        </div>
      </Link>
      {action ? <div className="movie-card__action">{action}</div> : null}
    </article>
  );
}
