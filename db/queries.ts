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
    `SELECT * FROM movie_details
     ORDER BY (backdrop_path IS NULL), popularity DESC
     LIMIT 1`
  );
  return rows[0] ?? null;
}

// Trending: the catalogue's most popular films by TMDB popularity.
export async function getTrendingMovies(limit = 12): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT * FROM movie_details ORDER BY popularity DESC LIMIT ?`,
    [limit]
  );
  return rows;
}

// Top rated: highest average score, but only films with enough votes to trust.
export async function getTopRatedMovies(limit = 8): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT * FROM movie_details
     WHERE vote_count >= 100
     ORDER BY vote_average DESC, vote_count DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

// Genre shortcuts with a real count of films in each genre.
export async function getGenreShortcuts(limit = 8): Promise<Genre[]> {
  const [rows] = await pool.execute<GenreRow[]>(
    `SELECT g.*, COUNT(*) AS movie_count
     FROM genres g
     JOIN movie_genres mg ON mg.genre_id = g.id
     GROUP BY g.id
     ORDER BY movie_count DESC, g.name
     LIMIT ?`,
    [limit]
  );
  return rows;
}

export async function getGenres(): Promise<Genre[]> {
  const [rows] = await pool.execute<GenreRow[]>(
    `SELECT g.*, COUNT(mg.movie_id) AS movie_count
     FROM genres g
     LEFT JOIN movie_genres mg ON mg.genre_id = g.id
     GROUP BY g.id
     ORDER BY g.name`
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
    where.push("(title LIKE ? OR overview LIKE ?)");
    const like = `%${filters.query}%`;
    params.push(like, like);
  }
  if (filters.genreId) {
    where.push("id IN (SELECT movie_id FROM movie_genres WHERE genre_id = ?)");
    params.push(filters.genreId);
  }
  if (filters.year) {
    where.push("release_year = ?");
    params.push(filters.year);
  }
  if (filters.minRating) {
    where.push("vote_average >= ?");
    params.push(filters.minRating);
  }

  const order =
    filters.sort === "rating"
      ? "vote_average DESC, vote_count DESC"
      : filters.sort === "newest"
        ? "release_year DESC, popularity DESC"
        : "popularity DESC";

  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT * FROM movie_details
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY ${order}
     LIMIT ${Math.min(Math.max(Math.trunc(filters.limit ?? 48) || 48, 1), 48)}`,
    params
  );
  return rows;
}

// One film plus the community average from this site's own ratings.
export async function getMovieById(id: number): Promise<Movie | null> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT d.*,
       (SELECT ROUND(AVG(score), 1) FROM ratings WHERE movie_id = d.id) AS user_score,
       (SELECT COUNT(*) FROM ratings WHERE movie_id = d.id) AS user_rating_count
     FROM movie_details d
     WHERE d.id = ?`,
    [id]
  );
  return rows[0] ?? null;
}

// Similar films ranked by how many genres they share with this one.
export async function getSimilarMovies(movieId: number, limit = 6): Promise<Movie[]> {
  const [rows] = await pool.execute<MovieRow[]>(
    `SELECT d.*, COUNT(*) AS shared_genres
     FROM movie_genres a
     JOIN movie_genres b ON b.genre_id = a.genre_id AND b.movie_id <> a.movie_id
     JOIN movie_details d ON d.id = b.movie_id
     WHERE a.movie_id = ?
     GROUP BY d.id
     ORDER BY shared_genres DESC, d.vote_average DESC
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

// Update the member's existing score; insert one if they have not rated the film yet.
export async function addRating(userId: number, movieId: number, score: number): Promise<void> {
  const [updated] = await pool.execute<ResultSetHeader>(
    "UPDATE ratings SET score = ? WHERE user_id = ? AND movie_id = ?",
    [score, userId, movieId]
  );
  if (updated.affectedRows === 0) {
    await pool.execute("INSERT INTO ratings (user_id, movie_id, score) VALUES (?, ?, ?)", [
      userId,
      movieId,
      score,
    ]);
  }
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
// The transaction keeps the delete-then-insert pair atomic (db/procedures.sql
// holds the same logic as a stored procedure).
export async function toggleWatchlist(userId: number, movieId: number): Promise<boolean> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [removed] = await connection.execute<ResultSetHeader>(
      "DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?",
      [userId, movieId]
    );
    const saved = removed.affectedRows === 0;
    if (saved) {
      await connection.execute("INSERT INTO watchlist (user_id, movie_id) VALUES (?, ?)", [
        userId,
        movieId,
      ]);
    }
    await connection.commit();
    return saved;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getWatchlistForUser(userId: number): Promise<WatchlistMovie[]> {
  const [rows] = await pool.execute<WatchlistRow[]>(
    `SELECT d.*, DATE_FORMAT(w.created_at, '%Y-%m-%d') AS saved_at, r.score AS my_score
     FROM watchlist w
     JOIN movie_details d ON d.id = w.movie_id
     LEFT JOIN ratings r ON r.movie_id = w.movie_id AND r.user_id = w.user_id
     WHERE w.user_id = ?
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
     SELECT d.*, SUM(lg.weight) AS match_score
     FROM movie_details d
     JOIN movie_genres mg ON mg.movie_id = d.id
     JOIN liked_genres lg ON lg.genre_id = mg.genre_id
     WHERE d.id NOT IN (SELECT movie_id FROM ratings WHERE user_id = ?)
     GROUP BY d.id
     ORDER BY match_score DESC, d.vote_average DESC, d.vote_count DESC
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
