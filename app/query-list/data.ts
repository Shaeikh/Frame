// Every SQL statement in the project, with what it does and where it is used.
// The runtime statements are copied from db/queries.ts, the seed ones from db/seed.ts,
// and the setup ones from the .sql files in db/.
export type Kind =
  | "SELECT"
  | "INSERT"
  | "UPDATE"
  | "DELETE"
  | "DDL"
  | "TCL"
  | "DCL"
  | "PROCEDURE"
  | "TRIGGER";

export type Query = {
  id: string;
  name: string;
  kinds: Kind[];
  summary: string;
  usedBy: string[];
  params?: string;
  returns?: string;
  sql: string;
};

export type Section = {
  id: string;
  title: string;
  blurb: string;
  queries: Query[];
};

export const sections: Section[] = [
  {
    id: "catalogue",
    title: "Catalogue",
    blurb: "Read-only queries behind the home page, browse page and film pages.",
    queries: [
      {
        id: "getFeaturedMovie",
        name: "getFeaturedMovie",
        kinds: ["SELECT"],
        summary:
          "Picks the hero film. Films with backdrop artwork come first, then the most popular one.",
        usedBy: ["Home /"],
        returns: "One film with its genres, or nothing if the catalogue is empty.",
        sql: `SELECT * FROM movie_details
ORDER BY (backdrop_path IS NULL), popularity DESC
LIMIT 1`,
      },
      {
        id: "getTrendingMovies",
        name: "getTrendingMovies",
        kinds: ["SELECT"],
        summary: "The most popular films by TMDB popularity. Fills the Trending rail.",
        usedBy: ["Home /"],
        params: "limit (default 12)",
        returns: "A list of films with genres.",
        sql: `SELECT * FROM movie_details ORDER BY popularity DESC LIMIT ?`,
      },
      {
        id: "getTopRatedMovies",
        name: "getTopRatedMovies",
        kinds: ["SELECT"],
        summary:
          "Highest average score, but only films with at least 100 votes so a handful of votes cannot top the list.",
        usedBy: ["Home /"],
        params: "limit (default 8)",
        returns: "A list of films with genres.",
        sql: `SELECT * FROM movie_details
WHERE vote_count >= 100
ORDER BY vote_average DESC, vote_count DESC
LIMIT ?`,
      },
      {
        id: "getGenreShortcuts",
        name: "getGenreShortcuts",
        kinds: ["SELECT"],
        summary: "The genres with the most films, each with its real film count. Used for the genre shortcut tiles.",
        usedBy: ["Home /"],
        params: "limit (default 8)",
        returns: "Genres with movie_count.",
        sql: `SELECT g.*, COUNT(*) AS movie_count
FROM genres g
JOIN movie_genres mg ON mg.genre_id = g.id
GROUP BY g.id
ORDER BY movie_count DESC, g.name
LIMIT ?`,
      },
      {
        id: "getGenres",
        name: "getGenres",
        kinds: ["SELECT"],
        summary:
          "Every genre in alphabetical order with its film count. LEFT JOIN keeps genres that have no films yet.",
        usedBy: ["Browse /browse (genre filter)"],
        returns: "All genres with movie_count.",
        sql: `SELECT g.*, COUNT(mg.movie_id) AS movie_count
FROM genres g
LEFT JOIN movie_genres mg ON mg.genre_id = g.id
GROUP BY g.id
ORDER BY g.name`,
      },
      {
        id: "searchMovies",
        name: "searchMovies",
        kinds: ["SELECT"],
        summary:
          "Search and filter the catalogue. Each condition is added to the WHERE clause only when the visitor set that filter, and the sort order is chosen from a fixed list. Values are always passed as parameters.",
        usedBy: ["Browse /browse", "Search palette /api/search"],
        params: "query, genreId, year, minRating, sort (popular, rating, newest), limit (max 48)",
        returns: "Up to 48 films with genres.",
        sql: `SELECT * FROM movie_details
WHERE (title LIKE ? OR overview LIKE ?)          -- only if a search word was typed
  AND id IN (SELECT movie_id FROM movie_genres WHERE genre_id = ?)  -- only if a genre was chosen
  AND release_year = ?                            -- only if a year was chosen
  AND vote_average >= ?                           -- only if a minimum rating was chosen
ORDER BY popularity DESC                          -- or rating / newest
LIMIT 48`,
      },
      {
        id: "getMovieById",
        name: "getMovieById",
        kinds: ["SELECT"],
        summary:
          "One film plus the community average and rating count taken from this site's own ratings table.",
        usedBy: ["Film page /movies/[id]"],
        params: "id",
        returns: "The film with user_score and user_rating_count, or nothing.",
        sql: `SELECT d.*,
  (SELECT ROUND(AVG(score), 1) FROM ratings WHERE movie_id = d.id) AS user_score,
  (SELECT COUNT(*)             FROM ratings WHERE movie_id = d.id) AS user_rating_count
FROM movie_details d
WHERE d.id = ?`,
      },
      {
        id: "getSimilarMovies",
        name: "getSimilarMovies",
        kinds: ["SELECT"],
        summary:
          "Films that share genres with the one being viewed, ranked by how many genres they share, then by rating. A self join on movie_genres finds the matches.",
        usedBy: ["Film page /movies/[id]"],
        params: "movieId, limit (default 6)",
        returns: "A list of films with shared_genres.",
        sql: `SELECT d.*, COUNT(*) AS shared_genres
FROM movie_genres a
JOIN movie_genres b ON b.genre_id = a.genre_id AND b.movie_id <> a.movie_id
JOIN movie_details d ON d.id = b.movie_id
WHERE a.movie_id = ?
GROUP BY d.id
ORDER BY shared_genres DESC, d.vote_average DESC
LIMIT ?`,
      },
      {
        id: "getRandomMovieId",
        name: "getRandomMovieId",
        kinds: ["SELECT"],
        summary: "Any one film, chosen at random. Powers the \"I'm feeling lucky\" button.",
        usedBy: ["Browse /browse (lucky button)"],
        returns: "A film id, or nothing.",
        sql: `SELECT id FROM movies ORDER BY RAND() LIMIT 1`,
      },
    ],
  },
  {
    id: "ratings",
    title: "Ratings",
    blurb: "A member scores a film from 1 to 10. One score per member per film.",
    queries: [
      {
        id: "getRatingForUser",
        name: "getRatingForUser",
        kinds: ["SELECT"],
        summary: "The score the signed-in member gave this film, so the rating form can show it.",
        usedBy: ["Film page /movies/[id]"],
        params: "userId, movieId",
        returns: "The score, or nothing if not rated.",
        sql: `SELECT score FROM ratings WHERE user_id = ? AND movie_id = ?`,
      },
      {
        id: "addRating-update",
        name: "addRating (step 1)",
        kinds: ["UPDATE"],
        summary:
          "Changes the member's existing score. If it matches no row the member has not rated the film yet and step 2 runs.",
        usedBy: ["Rating form (rateMovieAction)"],
        params: "score, userId, movieId",
        returns: "The number of rows matched.",
        sql: `UPDATE ratings SET score = ? WHERE user_id = ? AND movie_id = ?`,
      },
      {
        id: "addRating-insert",
        name: "addRating (step 2)",
        kinds: ["INSERT"],
        summary: "Saves a first rating. Only runs when step 1 updated nothing.",
        usedBy: ["Rating form (rateMovieAction)"],
        params: "userId, movieId, score",
        sql: `INSERT INTO ratings (user_id, movie_id, score) VALUES (?, ?, ?)`,
      },
      {
        id: "removeRating",
        name: "removeRating",
        kinds: ["DELETE"],
        summary: "Deletes a member's rating. Defined and ready, but no page calls it yet.",
        usedBy: ["Not used by a page yet"],
        params: "userId, movieId",
        sql: `DELETE FROM ratings WHERE user_id = ? AND movie_id = ?`,
      },
    ],
  },
  {
    id: "watchlist",
    title: "Watchlist",
    blurb: "Films a member saved to watch later.",
    queries: [
      {
        id: "isInWatchlist",
        name: "isInWatchlist",
        kinds: ["SELECT"],
        summary: "Whether the member has already saved this film. Decides the button label.",
        usedBy: ["Film page /movies/[id]"],
        params: "userId, movieId",
        returns: "True when a row exists.",
        sql: `SELECT 1 FROM watchlist WHERE user_id = ? AND movie_id = ?`,
      },
      {
        id: "toggleWatchlist-delete",
        name: "toggleWatchlist (step 1)",
        kinds: ["DELETE"],
        summary:
          "Removes the film from the watchlist. If a row was removed the film is now unsaved and the function stops.",
        usedBy: ["Watchlist button (toggleWatchlistAction)"],
        params: "userId, movieId",
        returns: "The number of rows deleted.",
        sql: `DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?`,
      },
      {
        id: "toggleWatchlist-insert",
        name: "toggleWatchlist (step 2)",
        kinds: ["INSERT"],
        summary: "Saves the film. Runs only when step 1 deleted nothing.",
        usedBy: ["Watchlist button (toggleWatchlistAction)"],
        params: "userId, movieId",
        sql: `INSERT INTO watchlist (user_id, movie_id) VALUES (?, ?)`,
      },
      {
        id: "toggleWatchlist-tcl",
        name: "toggleWatchlist (transaction)",
        kinds: ["TCL"],
        summary:
          "Steps 1 and 2 run inside one transaction so they succeed or fail together. The driver sends START TRANSACTION, then COMMIT on success or ROLLBACK on any error.",
        usedBy: ["Watchlist button (toggleWatchlistAction)"],
        sql: `START TRANSACTION;
-- step 1: DELETE FROM watchlist ...
-- step 2: INSERT INTO watchlist ... (only if step 1 deleted nothing)
COMMIT;      -- on success
-- ROLLBACK; -- on error`,
      },
      {
        id: "getWatchlistForUser",
        name: "getWatchlistForUser",
        kinds: ["SELECT"],
        summary:
          "The member's saved films, newest first, with the date saved and the member's own score if they rated it.",
        usedBy: ["Watchlist /watchlist"],
        params: "userId",
        returns: "Films with saved_at and my_score.",
        sql: `SELECT d.*, DATE_FORMAT(w.created_at, '%Y-%m-%d') AS saved_at, r.score AS my_score
FROM watchlist w
JOIN movie_details d ON d.id = w.movie_id
LEFT JOIN ratings r ON r.movie_id = w.movie_id AND r.user_id = w.user_id
WHERE w.user_id = ?
ORDER BY w.created_at DESC`,
      },
    ],
  },
  {
    id: "recommendations",
    title: "Recommendations",
    blurb: "Everything on the For You page is built from the member's own ratings.",
    queries: [
      {
        id: "getRecommendationsForUser",
        name: "getRecommendationsForUser",
        kinds: ["SELECT"],
        summary:
          "The recommender. A WITH clause weights every genre the member rated 7 or higher by how often it appears. Each unrated film is then scored by the summed weight of the genres it shares, and the best matches come first.",
        usedBy: ["For You /for-you"],
        params: "userId (used twice), limit (default 18)",
        returns: "Films with match_score.",
        sql: `WITH liked_genres AS (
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
      },
      {
        id: "getUserGenreProfile",
        name: "getUserGenreProfile",
        kinds: ["SELECT"],
        summary:
          "The genres behind the recommendations: how many films the member rated 7+ in each, and their average score. Shown in the Your taste panel.",
        usedBy: ["For You /for-you"],
        params: "userId, limit (default 5)",
        returns: "id, name, rated_count, avg_score.",
        sql: `SELECT g.id, g.name, COUNT(*) AS rated_count, ROUND(AVG(r.score), 1) AS avg_score
FROM ratings r
JOIN movie_genres mg ON mg.movie_id = r.movie_id
JOIN genres g ON g.id = mg.genre_id
WHERE r.user_id = ? AND r.score >= 7
GROUP BY g.id
ORDER BY rated_count DESC, avg_score DESC
LIMIT ?`,
      },
      {
        id: "getUserRecentRatings",
        name: "getUserRecentRatings",
        kinds: ["SELECT"],
        summary: "The member's latest ratings with the date, newest first.",
        usedBy: ["For You /for-you"],
        params: "userId, limit (default 5)",
        returns: "id, title, score, rated_on.",
        sql: `SELECT m.id, m.title, r.score, DATE_FORMAT(r.updated_at, '%Y-%m-%d') AS rated_on
FROM ratings r
JOIN movies m ON m.id = r.movie_id
WHERE r.user_id = ?
ORDER BY r.updated_at DESC
LIMIT ?`,
      },
    ],
  },
  {
    id: "accounts",
    title: "Accounts and sessions",
    blurb: "Sign up, sign in and stay signed in. Only a hash of the session token is stored.",
    queries: [
      {
        id: "createUser",
        name: "createUser",
        kinds: ["INSERT"],
        summary:
          "Registers a member. The password arrives already bcrypt-hashed. The trigger in db/triggers.sql also lower-cases the email.",
        usedBy: ["Sign up /signup"],
        params: "email, displayName, passwordHash",
        returns: "The new user id.",
        sql: `INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?)`,
      },
      {
        id: "getUserByEmail",
        name: "getUserByEmail",
        kinds: ["SELECT"],
        summary: "Finds a member by email, to reject duplicate sign-ups and to check a password at sign-in.",
        usedBy: ["Sign up /signup", "Sign in /login"],
        params: "email",
        returns: "id, email, display_name, password_hash, or nothing.",
        sql: `SELECT id, email, display_name, password_hash FROM users WHERE email = ?`,
      },
      {
        id: "createSession-purge",
        name: "createSession (step 1)",
        kinds: ["DELETE"],
        summary: "Clears every expired session before a new one is created, so the table never grows without limit.",
        usedBy: ["Sign up and sign in"],
        sql: `DELETE FROM sessions WHERE expires_at <= NOW()`,
      },
      {
        id: "createSession-insert",
        name: "createSession (step 2)",
        kinds: ["INSERT"],
        summary: "Stores the SHA-256 hash of the session token with the member and an expiry (7 days).",
        usedBy: ["Sign up and sign in"],
        params: "tokenHash, userId, expiresAt",
        sql: `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`,
      },
      {
        id: "getSessionUser",
        name: "getSessionUser",
        kinds: ["SELECT"],
        summary:
          "Turns the cookie into a signed-in member. Valid only while the session has not expired.",
        usedBy: ["Header on every page", "Pages that require sign-in"],
        params: "tokenHash",
        returns: "The member and session, or nothing.",
        sql: `SELECT u.id, u.email, u.display_name, s.token_hash, s.expires_at
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.token_hash = ? AND s.expires_at > NOW()`,
      },
      {
        id: "deleteSession",
        name: "deleteSession",
        kinds: ["DELETE"],
        summary: "Signs the member out by removing their session.",
        usedBy: ["Sign out button"],
        params: "tokenHash",
        sql: `DELETE FROM sessions WHERE token_hash = ?`,
      },
    ],
  },
  {
    id: "seed",
    title: "Catalogue import (seed script)",
    blurb:
      "db/seed.ts, run with npm run db:seed. Safe to repeat: films are updated by tmdb_id or inserted when new, and users, ratings and watchlists are never touched.",
    queries: [
      {
        id: "seed-genre-update",
        name: "Update a genre",
        kinds: ["UPDATE"],
        summary: "Refreshes a genre's name by its TMDB id.",
        usedBy: ["npm run db:seed"],
        sql: `UPDATE genres SET name = ? WHERE tmdb_id = ?`,
      },
      {
        id: "seed-genre-insert",
        name: "Insert a genre",
        kinds: ["INSERT"],
        summary: "Adds the genre when the update matched nothing.",
        usedBy: ["npm run db:seed"],
        sql: `INSERT INTO genres (tmdb_id, name) VALUES (?, ?)`,
      },
      {
        id: "seed-genre-select",
        name: "Read genre ids",
        kinds: ["SELECT"],
        summary: "Loads every genre id by name so films can be linked to their genres.",
        usedBy: ["npm run db:seed"],
        sql: `SELECT id, name FROM genres`,
      },
      {
        id: "seed-movie-update",
        name: "Update a film",
        kinds: ["UPDATE"],
        summary: "Refreshes a film's details and scores by its TMDB id.",
        usedBy: ["npm run db:seed"],
        sql: `UPDATE movies
SET title = ?, overview = ?, release_year = ?, runtime = ?, poster_path = ?,
    backdrop_path = ?, vote_average = ?, vote_count = ?, popularity = ?
WHERE tmdb_id = ?`,
      },
      {
        id: "seed-movie-insert",
        name: "Insert a film",
        kinds: ["INSERT"],
        summary: "Adds a new film when the update matched nothing.",
        usedBy: ["npm run db:seed"],
        sql: `INSERT INTO movies
  (tmdb_id, title, overview, release_year, runtime, poster_path, backdrop_path,
   vote_average, vote_count, popularity)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      },
      {
        id: "seed-movie-select",
        name: "Find a film's id",
        kinds: ["SELECT"],
        summary: "Looks up the database id of the film that was just saved.",
        usedBy: ["npm run db:seed"],
        sql: `SELECT id FROM movies WHERE tmdb_id = ?`,
      },
      {
        id: "seed-links-delete",
        name: "Clear a film's genre links",
        kinds: ["DELETE"],
        summary: "Removes the film's old genre links so they can be rebuilt from TMDB's current list.",
        usedBy: ["npm run db:seed"],
        sql: `DELETE FROM movie_genres WHERE movie_id = ?`,
      },
      {
        id: "seed-links-insert",
        name: "Link a film to a genre",
        kinds: ["INSERT"],
        summary: "Adds one film-to-genre link. Runs once per genre of the film.",
        usedBy: ["npm run db:seed"],
        sql: `INSERT INTO movie_genres (movie_id, genre_id) VALUES (?, ?)`,
      },
    ],
  },
  {
    id: "setup",
    title: "Database setup",
    blurb: "Structure, view, procedure, trigger and access control. Run from the db/ folder with the mysql client.",
    queries: [
      {
        id: "ddl-users",
        name: "Create table users",
        kinds: ["DDL"],
        summary: "Registered members. password_hash is a bcrypt hash.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  display_name  VARCHAR(80) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
      },
      {
        id: "ddl-sessions",
        name: "Create table sessions",
        kinds: ["DDL"],
        summary: "Login sessions. The cookie holds a random token; only its SHA-256 hash is stored.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id    INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
)`,
      },
      {
        id: "ddl-movies",
        name: "Create table movies",
        kinds: ["DDL"],
        summary: "Film metadata imported from TMDB.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE movies (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  tmdb_id       INT NOT NULL UNIQUE,
  title         VARCHAR(255) NOT NULL,
  overview      TEXT NOT NULL,
  release_year  SMALLINT,
  runtime       SMALLINT,
  poster_path   VARCHAR(255),
  backdrop_path VARCHAR(255),
  vote_average  DECIMAL(3,1) NOT NULL DEFAULT 0,
  vote_count    INT NOT NULL DEFAULT 0,
  popularity    DECIMAL(10,3) NOT NULL DEFAULT 0,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
      },
      {
        id: "ddl-genres",
        name: "Create table genres",
        kinds: ["DDL"],
        summary: "Lookup table of genres.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE genres (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  tmdb_id INT NOT NULL UNIQUE,
  name    VARCHAR(50) NOT NULL UNIQUE
)`,
      },
      {
        id: "ddl-movie-genres",
        name: "Create table movie_genres",
        kinds: ["DDL"],
        summary: "Many-to-many link between films and genres.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE movie_genres (
  movie_id INT NOT NULL,
  genre_id INT NOT NULL,
  PRIMARY KEY (movie_id, genre_id),
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE CASCADE
)`,
      },
      {
        id: "ddl-ratings",
        name: "Create table ratings",
        kinds: ["DDL"],
        summary: "One 1 to 10 score per member per film.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE ratings (
  user_id    INT NOT NULL,
  movie_id   INT NOT NULL,
  score      TINYINT NOT NULL CHECK (score BETWEEN 1 AND 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
)`,
      },
      {
        id: "ddl-watchlist",
        name: "Create table watchlist",
        kinds: ["DDL"],
        summary: "Films a member saved to watch later.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE TABLE watchlist (
  user_id    INT NOT NULL,
  movie_id   INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
)`,
      },
      {
        id: "ddl-view",
        name: "Create view movie_details",
        kinds: ["DDL"],
        summary:
          "A film together with its genres as one text value. Most read queries start from this view so the genre joins are written once.",
        usedBy: ["db/schema.sql"],
        sql: `CREATE VIEW movie_details AS
SELECT m.*, GROUP_CONCAT(g.name ORDER BY g.name SEPARATOR ', ') AS genres
FROM movies m
LEFT JOIN movie_genres mg ON mg.movie_id = m.id
LEFT JOIN genres g ON g.id = mg.genre_id
GROUP BY m.id`,
      },
      {
        id: "ddl-reset",
        name: "Drop everything",
        kinds: ["DDL"],
        summary:
          "Removes the view and every table, including users, ratings and watchlists. Foreign key checks are switched off so the order does not matter. Run schema.sql afterwards.",
        usedBy: ["db/reset.sql"],
        sql: `DROP VIEW IF EXISTS movie_details;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS watchlist, ratings, movie_genres, sessions, movies, genres, users;
SET FOREIGN_KEY_CHECKS = 1;`,
      },
      {
        id: "procedure",
        name: "toggle_watchlist",
        kinds: ["PROCEDURE"],
        summary:
          "The same add-or-remove logic as toggleWatchlist, stored inside the database. Call it with CALL toggle_watchlist(user_id, movie_id).",
        usedBy: ["db/procedures.sql"],
        params: "p_user, p_movie",
        sql: `CREATE PROCEDURE toggle_watchlist(IN p_user INT, IN p_movie INT)
BEGIN
  IF EXISTS (SELECT 1 FROM watchlist WHERE user_id = p_user AND movie_id = p_movie) THEN
    DELETE FROM watchlist WHERE user_id = p_user AND movie_id = p_movie;
  ELSE
    INSERT INTO watchlist (user_id, movie_id) VALUES (p_user, p_movie);
  END IF;
END`,
      },
      {
        id: "trigger",
        name: "users_lowercase_email",
        kinds: ["TRIGGER"],
        summary: "Runs before every insert on users and stores the email in lower case, whatever the caller sent.",
        usedBy: ["db/triggers.sql"],
        sql: `CREATE TRIGGER users_lowercase_email
BEFORE INSERT ON users
FOR EACH ROW SET NEW.email = LOWER(NEW.email)`,
      },
      {
        id: "tcl",
        name: "Transaction control demo",
        kinds: ["TCL"],
        summary:
          "COMMIT saves a change permanently, SAVEPOINT marks a point in a transaction and ROLLBACK undoes everything since the last COMMIT. In this demo the watchlist insert survives and the rating is undone.",
        usedBy: ["db/tcl.sql"],
        sql: `SET autocommit = 0;

INSERT INTO watchlist (user_id, movie_id) VALUES (1, 1);
COMMIT;

INSERT INTO ratings (user_id, movie_id, score) VALUES (1, 1, 8);
SAVEPOINT after_rating;

ROLLBACK;
SET autocommit = 1;`,
      },
      {
        id: "dcl",
        name: "Access control",
        kinds: ["DCL"],
        summary:
          "GRANT gives the app user the data privileges it needs and REVOKE takes DROP away. Run as a MySQL admin.",
        usedBy: ["db/dcl.sql"],
        sql: `GRANT SELECT, INSERT, UPDATE, DELETE ON movie_recommendation.* TO 'movie_app'@'localhost';
REVOKE DROP ON movie_recommendation.* FROM 'movie_app'@'localhost';`,
      },
    ],
  },
];
