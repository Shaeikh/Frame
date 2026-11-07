import Image from "next/image";
import type { Movie } from "@/db/queries";
import { posterUrl } from "../images";
import { formatYear } from "../format";

type PosterProps = {
  movie: Pick<Movie, "title" | "poster_path" | "release_year">;
  size?: "w342" | "w500";
  preload?: boolean;
  sizes?: string;
};

// When TMDB has no artwork, the fallback is a typographic cover, not an empty
// frame. Both the poster title and year are already read beside it.
export function Poster({
  movie,
  size = "w342",
  preload = false,
  sizes = "(min-width: 60rem) 18vw, (min-width: 40rem) 30vw, 46vw",
}: PosterProps) {
  const src = posterUrl(movie.poster_path, size);

  if (!src) {
    return (
      <div className="poster poster--fallback" aria-hidden="true">
        <span className="poster__year">{formatYear(movie.release_year)}</span>
        <span className="poster__initial">{movie.title.trim().charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <div className="poster">
      <Image src={src} alt="" fill preload={preload} sizes={sizes} />
    </div>
  );
}
