import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "./connection";

// Every SQL statement the site runs lives in this file. Pages import the named
// functions below and never build a query themselves.

export type Movie = {
  id: number;
  tmdb_id: number;
  title: string;
  overview: string;
  release_year: number | null;
  runtime: number | null;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genres: string | null;
  user_score?: number | null;
  user_rating_count?: number | null;
};

export type Genre = {
  id: number;
  tmdb_id: number;
  name: string;
  movie_count: number;
};

export type WatchlistMovie = Movie & { saved_at: string; my_score: number | null };

export type SessionUser = {
  id: number;
  email: string;
  display_name: string;
  token_hash: string;
  expires_at: Date;
};

type MovieRow = RowDataPacket & Movie;
type GenreRow = RowDataPacket & Genre;
type WatchlistRow = RowDataPacket & WatchlistMovie;
type SessionUserRow = RowDataPacket & SessionUser;

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

// The hero film: prefer one with artwork, then the most popular title.
export async function getFeaturedMovie(): Promise<Movie | null> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*, GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movies m
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     GROUP BY m.id
     ORDER BY (m.backdrop_path IS NULL) ASC, m.popularity DESC
     LIMIT 1`
  );
  return rows[0] ?? null;
}

// Trending: the catalogue's most popular films by TMDB popularity.
export async function getTrendingMovies(limit = 12): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*, GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movies m
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     GROUP BY m.id
     ORDER BY m.popularity DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

// Top rated: highest average score, but only films with enough votes to trust.
export async function getTopRatedMovies(limit = 8): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*, GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movies m
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     WHERE m.vote_count >= 100
     GROUP BY m.id
     ORDER BY m.vote_average DESC, m.vote_count DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

// Genre shortcuts with a real count of films in each genre.
export async function getGenreShortcuts(limit = 8): Promise<Genre[]> {
  const [rows] = await pool.execute<GenreRow[]>(
    `SELECT g.id, g.tmdb_id, g.name, COUNT(mg.movie_id) AS movie_count
     FROM genres g
     JOIN movie_genres mg ON mg.genre_id = g.id
     GROUP BY g.id
     ORDER BY movie_count DESC, g.name ASC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

export async function getGenres(): Promise<Genre[]> {
  const [rows] = await pool.execute<GenreRow[]>(
    `SELECT g.id, g.tmdb_id, g.name, COUNT(mg.movie_id) AS movie_count
     FROM genres g
     LEFT JOIN movie_genres mg ON mg.genre_id = g.id
     GROUP BY g.id
     ORDER BY g.name ASC`
  );
  return rows;
}

export type SearchFilters = {
  query?: string;
  genreId?: number;
  year?: number;
  minRating?: number;
  sort?: "popular" | "rating" | "newest";
  // Caps the rows returned; the catalogue pages use the default of 48.
  limit?: number;
};

// Search builds its WHERE clause from the filters the visitor actually set.
export async function searchMovies(filters: SearchFilters): Promise<Movie[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.query) {
    where.push("(m.title LIKE ? OR m.overview LIKE ?)");
    const like = `%${filters.query}%`;
    params.push(like, like);
  }
  if (filters.genreId) {
    where.push(
      "EXISTS (SELECT 1 FROM movie_genres fg WHERE fg.movie_id = m.id AND fg.genre_id = ?)"
    );
    params.push(filters.genreId);
  }
  if (filters.year) {
    where.push("m.release_year = ?");
    params.push(filters.year);
  }
  if (filters.minRating) {
    where.push("m.vote_average >= ?");
    params.push(filters.minRating);
  }

  const order =
    filters.sort === "rating"
      ? "m.vote_average DESC, m.vote_count DESC"
      : filters.sort === "newest"
        ? "m.release_year DESC, m.popularity DESC"
        : "m.popularity DESC";

  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*, GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movies m
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     GROUP BY m.id
     ORDER BY ${order}
     LIMIT ${Math.min(Math.max(Math.trunc(filters.limit ?? 48) || 48, 1), 48)}`,
    params
  );
  return rows;
}

// One film plus the community average from this site's own ratings.
export async function getMovieById(id: number): Promise<Movie | null> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*,
       GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres,
       (SELECT ROUND(AVG(r.score), 1) FROM ratings r WHERE r.movie_id = m.id) AS user_score,
       (SELECT COUNT(*) FROM ratings r WHERE r.movie_id = m.id) AS user_rating_count
     FROM movies m
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     WHERE m.id = ?
     GROUP BY m.id`,
    [id]
  );
  return rows[0] ?? null;
}

// Similar films ranked by how many genres they share with this one.
export async function getSimilarMovies(movieId: number, limit = 6): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT m.*,
       COUNT(*) AS shared_genres,
       GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movie_genres source
     JOIN movie_genres target
       ON target.genre_id = source.genre_id AND target.movie_id <> source.movie_id
     JOIN movies m ON m.id = target.movie_id
     JOIN genres g ON g.id = target.genre_id
     WHERE source.movie_id = ?
     GROUP BY m.id
     ORDER BY shared_genres DESC, m.vote_average DESC
     LIMIT ?`,
    [movieId, limit]
  );
  return rows;
}

// ---------------------------------------------------------------------------
// Ratings
// ---------------------------------------------------------------------------

export async function getRatingForUser(
  userId: number,
  movieId: number
): Promise<number | null> {
  const [rows] = await pool.execute<(RowDataPacket & { score: number })[]>(
    "SELECT score FROM ratings WHERE user_id = ? AND movie_id = ?",
    [userId, movieId]
  );
  return rows[0]?.score ?? null;
}

// Insert or replace one score. The composite primary key makes this an upsert.
export async function addRating(userId: number, movieId: number, score: number): Promise<void> {
  await pool.execute(
    `INSERT INTO ratings (user_id, movie_id, score)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE score = VALUES(score)`,
    [userId, movieId, score]
  );
}

export async function removeRating(userId: number, movieId: number): Promise<void> {
  await pool.execute("DELETE FROM ratings WHERE user_id = ? AND movie_id = ?", [
    userId,
    movieId,
  ]);
}

// ---------------------------------------------------------------------------
// Watchlist
// ---------------------------------------------------------------------------

export async function isInWatchlist(userId: number, movieId: number): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT 1 FROM watchlist WHERE user_id = ? AND movie_id = ?",
    [userId, movieId]
  );
  return rows.length > 0;
}

// Add when absent, remove when present. Returns true if the film is now saved.
export async function toggleWatchlist(userId: number, movieId: number): Promise<boolean> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute<RowDataPacket[]>(
      "SELECT 1 FROM watchlist WHERE user_id = ? AND movie_id = ? FOR UPDATE",
      [userId, movieId]
    );

    if (existing.length > 0) {
      await connection.execute("DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?", [
        userId,
        movieId,
      ]);
      await connection.commit();
      return false;
    }

    await connection.execute("INSERT INTO watchlist (user_id, movie_id) VALUES (?, ?)", [
      userId,
      movieId,
    ]);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getWatchlistForUser(userId: number): Promise<WatchlistMovie[]> {
  const [rows] = await pool.execute<WatchlistRow[]>(
    `SELECT m.*,
       GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres,
       DATE_FORMAT(w.created_at, '%Y-%m-%d') AS saved_at,
       r.score AS my_score
     FROM watchlist w
     JOIN movies m ON m.id = w.movie_id
     LEFT JOIN movie_genres mg ON mg.movie_id = m.id
     LEFT JOIN genres g ON g.id = mg.genre_id
     LEFT JOIN ratings r ON r.movie_id = m.id AND r.user_id = w.user_id
     WHERE w.user_id = ?
     GROUP BY m.id, w.created_at, r.score
     ORDER BY w.created_at DESC`,
    [userId]
  );
  return rows;
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

// Score = how strongly a film's genres match the genres this user rates 7+.
// Films the user has already rated are removed before ranking.
export async function getRecommendationsForUser(userId: number, limit = 18): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `WITH liked_genres AS (
       SELECT mg.genre_id, COUNT(*) AS weight
       FROM ratings r
       JOIN movie_genres mg ON mg.movie_id = r.movie_id
       WHERE r.user_id = ? AND r.score >= 7
       GROUP BY mg.genre_id
     )
     SELECT m.*,
       SUM(lg.weight) AS match_score,
       GROUP_CONCAT(DISTINCT g.name ORDER BY g.name SEPARATOR ', ') AS genres
     FROM movies m
     JOIN movie_genres mg ON mg.movie_id = m.id
     JOIN liked_genres lg ON lg.genre_id = mg.genre_id
     JOIN genres g ON g.id = mg.genre_id
     LEFT JOIN ratings mine ON mine.movie_id = m.id AND mine.user_id = ?
     WHERE mine.user_id IS NULL
     GROUP BY m.id
     ORDER BY match_score DESC, m.vote_average DESC, m.vote_count DESC
     LIMIT ?`,
    [userId, userId, limit]
  );
  return rows;
}

// The genres behind a member's recommendations, with their real rating counts.
export async function getUserGenreProfile(
  userId: number,
  limit = 5
): Promise<{ id: number; name: string; rated_count: number; avg_score: number }[]> {
  const [rows] = await pool.execute<
    (RowDataPacket & { id: number; name: string; rated_count: number; avg_score: number })[]
  >(
    `SELECT g.id, g.name, COUNT(*) AS rated_count, ROUND(AVG(r.score), 1) AS avg_score
     FROM ratings r
     JOIN movie_genres mg ON mg.movie_id = r.movie_id
     JOIN genres g ON g.id = mg.genre_id
     WHERE r.user_id = ? AND r.score >= 7
     GROUP BY g.id
     ORDER BY rated_count DESC, avg_score DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows;
}

export async function getUserRecentRatings(
  userId: number,
  limit = 5
): Promise<{ id: number; title: string; score: number; rated_on: string }[]> {
  const [rows] = await pool.execute<
    (RowDataPacket & { id: number; title: string; score: number; rated_on: string })[]
  >(
    `SELECT m.id, m.title, r.score, DATE_FORMAT(r.updated_at, '%Y-%m-%d') AS rated_on
     FROM ratings r
     JOIN movies m ON m.id = r.movie_id
     WHERE r.user_id = ?
     ORDER BY r.updated_at DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows;
}

// ---------------------------------------------------------------------------
// Accounts and sessions
// ---------------------------------------------------------------------------

export async function createUser(
  email: string,
  displayName: string,
  passwordHash: string
): Promise<number> {
  const [result] = await pool.execute<ResultSetHeader>(
    "INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?)",
    [email, displayName, passwordHash]
  );
  return result.insertId;
}

export async function getUserByEmail(
  email: string
): Promise<{ id: number; email: string; display_name: string; password_hash: string } | null> {
  const [rows] = await pool.execute<
    (RowDataPacket & { id: number; email: string; display_name: string; password_hash: string })[]
  >("SELECT id, email, display_name, password_hash FROM users WHERE email = ?", [email]);
  return rows[0] ?? null;
}

export async function createSession(
  tokenHash: string,
  userId: number,
  expiresAt: Date
): Promise<void> {
  await pool.execute("DELETE FROM sessions WHERE expires_at <= NOW()");
  await pool.execute(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    [tokenHash, userId, expiresAt]
  );
}

// A session is only valid while it has not expired.
export async function getSessionUser(tokenHash: string): Promise<SessionUser | null> {
  const [rows] = await pool.execute<SessionUserRow[]>(
    `SELECT u.id, u.email, u.display_name, s.token_hash, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > NOW()`,
    [tokenHash]
  );
  return rows[0] ?? null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await pool.execute("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);
}

export async function getRandomMovieId(): Promise<number | null> {
  const [rows] = await pool.query<(RowDataPacket & { id: number })[]>(
    "SELECT id FROM movies ORDER BY RAND() LIMIT 1"
  );
  return rows[0]?.id ?? null;
}
