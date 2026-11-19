-- Frame database (MySQL 8.0+). Run once to create every table.

-- Registered members. password_hash is a bcrypt hash.
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  display_name  VARCHAR(80) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Login sessions. The cookie holds a random token; only its SHA-256 hash is stored.
CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id    INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Film metadata imported from TMDB.
CREATE TABLE movies (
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
);

CREATE TABLE genres (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  tmdb_id INT NOT NULL UNIQUE,
  name    VARCHAR(50) NOT NULL UNIQUE
);

-- Many-to-many link between films and genres.
CREATE TABLE movie_genres (
  movie_id INT NOT NULL,
  genre_id INT NOT NULL,
  PRIMARY KEY (movie_id, genre_id),
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE CASCADE
);

-- One 1 to 10 score per member per film.
CREATE TABLE ratings (
  user_id    INT NOT NULL,
  movie_id   INT NOT NULL,
  score      TINYINT NOT NULL CHECK (score BETWEEN 1 AND 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);

-- Films a member saved to watch later.
CREATE TABLE watchlist (
  user_id    INT NOT NULL,
  movie_id   INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);

-- A film together with its genres as one text value ("Action, Drama").
-- Most read queries start from this view instead of repeating the joins.
CREATE VIEW movie_details AS
SELECT m.*, GROUP_CONCAT(g.name ORDER BY g.name SEPARATOR ', ') AS genres
FROM movies m
LEFT JOIN movie_genres mg ON mg.movie_id = m.id
LEFT JOIN genres g ON g.id = mg.genre_id
GROUP BY m.id;
