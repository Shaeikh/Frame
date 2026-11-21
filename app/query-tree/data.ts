// Content for /query-tree. Every SQL snippet is taken from the real files in db/.
export type Example = {
  title: string;
  where: string;
  note: string;
  sql: string;
  result?: string;
};

export type Group = {
  id: string;
  tag: string;
  name: string;
  summary: string;
  commands: string[];
  examples: Example[];
};

export const groups: Group[] = [
  {
    id: "ddl",
    tag: "DDL",
    name: "Data Definition",
    summary: "Creates and removes the structure of the database.",
    commands: ["CREATE TABLE", "CREATE VIEW", "DROP TABLE", "DROP VIEW", "SET FOREIGN_KEY_CHECKS"],
    examples: [
      {
        title: "Create a table",
        where: "db/schema.sql",
        note: "Seven tables: users, sessions, movies, genres, movie_genres, ratings, watchlist.",
        sql: `CREATE TABLE ratings (
  user_id    INT NOT NULL,
  movie_id   INT NOT NULL,
  score      TINYINT NOT NULL CHECK (score BETWEEN 1 AND 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);`,
        result: "All seven tables created without errors.",
      },
      {
        title: "Create a view",
        where: "db/schema.sql",
        note: "A saved query. Most reads start from it so the genre joins are written once.",
        sql: `CREATE VIEW movie_details AS
SELECT m.*, GROUP_CONCAT(g.name ORDER BY g.name SEPARATOR ', ') AS genres
FROM movies m
LEFT JOIN movie_genres mg ON mg.movie_id = m.id
LEFT JOIN genres g ON g.id = mg.genre_id
GROUP BY m.id;`,
        result: "Created on the live database; every page still loads.",
      },
      {
        title: "Drop every table",
        where: "db/reset.sql",
        note: "Foreign key checks are switched off so the tables can drop in any order.",
        sql: `DROP VIEW IF EXISTS movie_details;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS watchlist, ratings, movie_genres, sessions, movies, genres, users;
SET FOREIGN_KEY_CHECKS = 1;`,
        result: "All tables dropped (verified on a copy of the schema).",
      },
    ],
  },
  {
    id: "dml",
    tag: "DML",
    name: "Data Manipulation",
    summary: "Adds, changes and removes rows.",
    commands: ["INSERT", "UPDATE", "DELETE"],
    examples: [
      {
        title: "Insert a row",
        where: "createUser, addRating (first rating) in db/queries.ts",
        note: "Registers a member, or saves a first rating.",
        sql: `INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?);`,
        result: "New id returned.",
      },
      {
        title: "Update a rating",
        where: "addRating in db/queries.ts",
        note: "Runs first. Only when it matches no row (first rating) does the INSERT above run.",
        sql: `UPDATE ratings SET score = ? WHERE user_id = ? AND movie_id = ?;`,
        result: "Rated 7, 7, 9, 9: one row remained, score 9. No duplicate-key errors.",
      },
      {
        title: "Delete rows",
        where: "removeRating, deleteSession, createSession",
        note: "createSession also clears expired sessions before inserting.",
        sql: `DELETE FROM ratings  WHERE user_id = ? AND movie_id = ?;
DELETE FROM sessions WHERE expires_at <= NOW();`,
        result: "Expired session purged; the live one kept.",
      },
    ],
  },
  {
    id: "dql",
    tag: "DQL",
    name: "Data Query",
    summary: "Reads data. Every page of the site is built from these.",
    commands: ["SELECT", "VIEW", "JOIN", "GROUP BY", "Subquery (IN)", "CTE (WITH)", "ORDER BY RAND()"],
    examples: [
      {
        title: "Select from the view",
        where: "getTrendingMovies, getTopRatedMovies, getFeaturedMovie",
        note: "The genre joins live in the view, so these reads are one line each.",
        sql: `SELECT * FROM movie_details
WHERE vote_count >= 100
ORDER BY vote_average DESC, vote_count DESC
LIMIT ?;`,
        result: "Top rated: Batman: Knightfall Part 1 (9.1), Avatar Aang (9).",
      },
      {
        title: "Count per group",
        where: "getGenreShortcuts, getGenres",
        note: "Number of films in each genre.",
        sql: `SELECT g.*, COUNT(*) AS movie_count
FROM genres g
JOIN movie_genres mg ON mg.genre_id = g.id
GROUP BY g.id
ORDER BY movie_count DESC, g.name
LIMIT ?;`,
        result: "Drama 177, Thriller 91, Action 89.",
      },
      {
        title: "Scalar subquery",
        where: "getMovieById",
        note: "Community average and rating count beside the film.",
        sql: `SELECT d.*,
  (SELECT ROUND(AVG(score), 1) FROM ratings WHERE movie_id = d.id) AS user_score,
  (SELECT COUNT(*)             FROM ratings WHERE movie_id = d.id) AS user_rating_count
FROM movie_details d
WHERE d.id = ?;`,
        result: "Project Hail Mary: user_score 3, 1 rating.",
      },
      {
        title: "Filter with IN",
        where: "searchMovies (each condition added only when that filter is set)",
        note: "Search text, genre, year and minimum rating.",
        sql: `SELECT * FROM movie_details
WHERE (title LIKE ? OR overview LIKE ?)
  AND id IN (SELECT movie_id FROM movie_genres WHERE genre_id = ?)
  AND release_year = ?
  AND vote_average >= ?
ORDER BY popularity DESC
LIMIT 48;`,
        result: "Genre + year 1994 + rating 7: Léon: The Professional.",
      },
      {
        title: "Self join",
        where: "getSimilarMovies",
        note: "Films ranked by how many genres they share with this one.",
        sql: `SELECT d.*, COUNT(*) AS shared_genres
FROM movie_genres a
JOIN movie_genres b ON b.genre_id = a.genre_id AND b.movie_id <> a.movie_id
JOIN movie_details d ON d.id = b.movie_id
WHERE a.movie_id = ?
GROUP BY d.id
ORDER BY shared_genres DESC, d.vote_average DESC
LIMIT ?;`,
        result: "Interstellar, Spider-Man: Brand New Day, then ties on shared genres.",
      },
      {
        title: "Common table expression",
        where: "getRecommendationsForUser",
        note: "The recommender. Weights the genres a member rates 7+, then scores unrated films.",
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
ORDER BY match_score DESC, d.vote_average DESC
LIMIT ?;`,
        result: "After rating a sci-fi film 8: Interstellar, Spider-Man: Brand New Day, …",
      },
      {
        title: "Random row",
        where: "getRandomMovieId",
        note: "Powers the “I’m feeling lucky” button.",
        sql: `SELECT id FROM movies ORDER BY RAND() LIMIT 1;`,
        result: "A film id (95 in the test run).",
      },
    ],
  },
  {
    id: "tcl",
    tag: "TCL",
    name: "Transaction Control",
    summary: "Groups statements so they succeed or fail together.",
    commands: ["COMMIT", "ROLLBACK", "SAVEPOINT"],
    examples: [
      {
        title: "Commit, savepoint, rollback",
        where: "db/tcl.sql",
        note: "The committed insert survives; the rolled-back one does not. toggleWatchlist also uses COMMIT and ROLLBACK through the driver.",
        sql: `SET autocommit = 0;

INSERT INTO watchlist (user_id, movie_id) VALUES (1, 1);
COMMIT;

INSERT INTO ratings (user_id, movie_id, score) VALUES (1, 1, 8);
SAVEPOINT after_rating;

ROLLBACK;
SET autocommit = 1;`,
        result: "Before ROLLBACK: watchlist 1, ratings 1. After: watchlist 1, ratings 0.",
      },
    ],
  },
  {
    id: "dcl",
    tag: "DCL",
    name: "Data Control",
    summary: "Decides who may do what.",
    commands: ["GRANT", "REVOKE"],
    examples: [
      {
        title: "Grant and revoke",
        where: "db/dcl.sql",
        note: "Run as a MySQL admin. Not executed here because the app user cannot change privileges.",
        sql: `GRANT SELECT, INSERT, UPDATE, DELETE ON movie_recommendation.* TO 'movie_app'@'localhost';
REVOKE DROP ON movie_recommendation.* FROM 'movie_app'@'localhost';`,
      },
    ],
  },
  {
    id: "routines",
    tag: "PL/SQL",
    name: "Procedure and Trigger",
    summary: "Logic stored inside the database itself.",
    commands: ["CREATE PROCEDURE / CALL", "CREATE TRIGGER"],
    examples: [
      {
        title: "Stored procedure",
        where: "db/procedures.sql",
        note: "Adds a film to the watchlist, or removes it if already saved.",
        sql: `CREATE PROCEDURE toggle_watchlist(IN p_user INT, IN p_movie INT)
BEGIN
  IF EXISTS (SELECT 1 FROM watchlist WHERE user_id = p_user AND movie_id = p_movie) THEN
    DELETE FROM watchlist WHERE user_id = p_user AND movie_id = p_movie;
  ELSE
    INSERT INTO watchlist (user_id, movie_id) VALUES (p_user, p_movie);
  END IF;
END`,
        result: "CALL #1 added the row (count 1). CALL #2 removed it (count 0).",
      },
      {
        title: "Trigger",
        where: "db/triggers.sql",
        note: "Lower-cases every email on insert. Needs an admin account to install, so it was not executed here.",
        sql: `CREATE TRIGGER users_lowercase_email
BEFORE INSERT ON users
FOR EACH ROW SET NEW.email = LOWER(NEW.email);`,
      },
    ],
  },
];
