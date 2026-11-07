import { searchMovies } from "@/db/queries";

// Live search for the header palette: a handful of films, most popular first.
// With no query it returns what is popular right now.
export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  const movies = await searchMovies({ query: query || undefined, sort: "popular", limit: 7 });

  return Response.json({
    query,
    results: movies.map((movie) => ({
      id: movie.id,
      title: movie.title,
      release_year: movie.release_year,
      poster_path: movie.poster_path,
      genres: movie.genres,
      vote_average: movie.vote_average,
    })),
  });
}
