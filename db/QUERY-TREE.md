# Query tree

Every kind of SQL used in this project, where it lives, and where it runs.

- **DDL** (structure)
  - `CREATE TABLE`: `db/schema.sql` (users, sessions, movies, genres, movie_genres, ratings, watchlist)
  - `CREATE VIEW`: `db/schema.sql` (`movie_details`: a film plus its genres)
  - `DROP TABLE`, `DROP VIEW`: `db/reset.sql`
  - `SET FOREIGN_KEY_CHECKS`: `db/reset.sql` (session setting around the drops)
- **DML** (data changes)
  - `INSERT`: `createUser`, `createSession`, `addRating`, `toggleWatchlist`, seed `genres`, `movies` and `movie_genres` (`db/queries.ts`, `db/seed.ts`)
  - `UPDATE`: `addRating` (runs first; the `INSERT` only runs when no row matched), seed `genres` and `movies`
  - `DELETE`: `removeRating`, `deleteSession`, `createSession` (expired sessions), `toggleWatchlist`, seed `movie_genres`
- **DQL** (reading)
  - Plain `SELECT ... WHERE`: `getRatingForUser`, `isInWatchlist`, `getUserByEmail`, seed lookups
  - `SELECT` from the `movie_details` view: `getFeaturedMovie`, `getTrendingMovies`, `getTopRatedMovies`, `searchMovies`
  - `JOIN`: `getWatchlistForUser`, `getUserRecentRatings`, `getSessionUser`
  - `GROUP BY` with `COUNT`, `SUM`, `AVG`: `getGenreShortcuts`, `getGenres`, `getUserGenreProfile`, `getSimilarMovies`
  - Scalar subquery: `getMovieById`
  - `IN` / `NOT IN` subquery and `LIKE`: `searchMovies`, `getRecommendationsForUser`
  - Self join: `getSimilarMovies`
  - CTE (`WITH`): `getRecommendationsForUser`
  - `ORDER BY RAND()`: `getRandomMovieId`
- **TCL** (transactions)
  - `COMMIT`, `ROLLBACK`, `SAVEPOINT`: `db/tcl.sql` (`toggleWatchlist` also commits and rolls back through the driver)
- **DCL** (access)
  - `GRANT`, `REVOKE`: `db/dcl.sql`
- **Stored procedure**: `toggle_watchlist` in `db/procedures.sql`
- **Trigger**: `users_lowercase_email` in `db/triggers.sql`
