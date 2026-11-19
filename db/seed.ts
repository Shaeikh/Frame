// Catalogue import from TMDB.
//
//   npm run db:seed     fetches about 400 films (top rated, popular and trending)
//
// TMDB is the source; MySQL is the system of record. The app only ever reads the
// stored rows, so this runs once (and again whenever you want fresh scores). It
// is idempotent: films are updated by tmdb_id (or inserted when new) and their genre links rebuilt, so
// running it twice never duplicates a row or touches users, ratings or watchlists.

import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "./connection";

type CatalogueMovie = {
  tmdbId: number;
  title: string;
  overview: string;
  releaseYear: number | null;
  runtime: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  genres: string[];
};

const TMDB_BASE = "https://api.themoviedb.org/3";

type TmdbMovie = {
  id: number;
  title: string;
  overview: string;
  release_date?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number | null;
};

type TmdbGenre = { id: number; name: string };

function tmdbUrl(path: string, params: Record<string, string> = {}): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error(
      "TMDB_API_KEY is missing. Add your TMDB v3 API key to .env, then run `npm run db:seed` again."
    );
  }
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("language", "en-US");
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  return url.toString();
}

async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = tmdbUrl(path, params);

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) return (await response.json()) as T;
    if (response.status !== 429) {
      throw new Error(`TMDB ${response.status} for ${path}`);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
  throw new Error(`TMDB kept rate limiting ${path}`);
}

// Which TMDB lists feed the catalogue, and how many pages of each (20 films a page).
// Top rated brings the classics, popular and trending bring what people watch now.
const LISTS = [
  { path: "/movie/top_rated", label: "top rated", pages: 10 },
  { path: "/movie/popular", label: "popular", pages: 6 },
  { path: "/trending/movie/week", label: "trending", pages: 4 },
];

async function fetchCatalogue(genreById: Map<number, string>): Promise<CatalogueMovie[]> {
  const listed: TmdbMovie[] = [];
  for (const list of LISTS) {
    for (let page = 1; page <= list.pages; page += 1) {
      const data = await tmdbGet<{ results: TmdbMovie[] }>(list.path, { page: String(page) });
      listed.push(...data.results);
    }
    process.stdout.write(`Fetched ${list.pages} pages of ${list.label}\n`);
  }

  const unique = [...new Map(listed.map((movie) => [movie.id, movie])).values()];
  const catalogue: CatalogueMovie[] = [];

  // Details carry runtime and the authoritative genre list. Ten at a time stays
  // comfortably under TMDB's rate limit.
  for (let index = 0; index < unique.length; index += 10) {
    const batch = unique.slice(index, index + 10);
    const details = await Promise.allSettled(
      batch.map((movie) => tmdbGet<TmdbMovie>(`/movie/${movie.id}`))
    );

    batch.forEach((movie, position) => {
      const detail =
        details[position].status === "fulfilled" ? details[position].value : undefined;
      const genreNames = (detail?.genres ?? [])
        .map((genre) => genre.name)
        .filter(Boolean);

      catalogue.push({
        tmdbId: movie.id,
        title: movie.title,
        overview: movie.overview || "No overview is available for this film yet.",
        releaseYear: movie.release_date
          ? Number(movie.release_date.slice(0, 4))
          : null,
        runtime: detail?.runtime ?? null,
        posterPath: movie.poster_path,
        backdropPath: movie.backdrop_path,
        voteAverage: Number(movie.vote_average ?? 0),
        voteCount: movie.vote_count ?? 0,
        popularity: Number(movie.popularity ?? 0),
        genres:
          genreNames.length > 0
            ? genreNames
            : (movie.genre_ids ?? [])
                .map((id) => genreById.get(id))
                .filter((name): name is string => Boolean(name)),
      });
    });

    process.stdout.write(`Fetched details ${Math.min(index + 10, unique.length)} of ${unique.length}\n`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  return catalogue;
}

async function saveGenres(genres: Map<string, number>): Promise<Map<string, number>> {
  for (const [name, tmdbId] of genres) {
    const [updated] = await pool.execute<ResultSetHeader>(
      "UPDATE genres SET name = ? WHERE tmdb_id = ?",
      [name, tmdbId]
    );
    if (updated.affectedRows === 0) {
      await pool.execute("INSERT INTO genres (tmdb_id, name) VALUES (?, ?)", [tmdbId, name]);
    }
  }

  const [rows] = await pool.execute<(RowDataPacket & { id: number; name: string })[]>(
    "SELECT id, name FROM genres"
  );
  return new Map(rows.map((row) => [row.name, row.id]));
}

async function seed(): Promise<void> {
  const genreResponse = await tmdbGet<{ genres: TmdbGenre[] }>("/genre/movie/list");
  const genreById = new Map(genreResponse.genres.map((genre) => [genre.id, genre.name]));
  const genresToWrite = new Map(genreResponse.genres.map((genre) => [genre.name, genre.id]));

  const catalogue = await fetchCatalogue(genreById);
  const genreIds = await saveGenres(genresToWrite);

  for (const movie of catalogue) {
    const [updated] = await pool.execute<ResultSetHeader>(
      `UPDATE movies
       SET title = ?, overview = ?, release_year = ?, runtime = ?, poster_path = ?,
           backdrop_path = ?, vote_average = ?, vote_count = ?, popularity = ?
       WHERE tmdb_id = ?`,
      [
        movie.title,
        movie.overview,
        movie.releaseYear,
        movie.runtime,
        movie.posterPath,
        movie.backdropPath,
        movie.voteAverage,
        movie.voteCount,
        movie.popularity,
        movie.tmdbId,
      ]
    );
    if (updated.affectedRows === 0) {
      await pool.execute(
        `INSERT INTO movies
           (tmdb_id, title, overview, release_year, runtime, poster_path, backdrop_path,
            vote_average, vote_count, popularity)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          movie.tmdbId,
          movie.title,
          movie.overview,
          movie.releaseYear,
          movie.runtime,
          movie.posterPath,
          movie.backdropPath,
          movie.voteAverage,
          movie.voteCount,
          movie.popularity,
        ]
      );
    }

    const [rows] = await pool.execute<
      (RowDataPacket & { id: number })[]
    >("SELECT id FROM movies WHERE tmdb_id = ?", [movie.tmdbId]);
    const movieId = rows[0]?.id;
    if (!movieId) continue;

    await pool.execute("DELETE FROM movie_genres WHERE movie_id = ?", [movieId]);
    for (const name of movie.genres) {
      const genreId = genreIds.get(name);
      if (genreId) {
        await pool.execute(
          "INSERT INTO movie_genres (movie_id, genre_id) VALUES (?, ?)",
          [movieId, genreId]
        );
      }
    }
  }

  console.log(`\nSeeded ${catalogue.length} films and ${genreIds.size} genres.`);
}

seed()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
