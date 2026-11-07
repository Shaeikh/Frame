-- Frame, movie recommendation database
-- MySQL 8.0+. Run this once to create every table, key and index.

CREATE TABLE IF NOT EXISTS users (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email        VARCHAR(255) NOT NULL,
  display_name VARCHAR(80)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Registered members. Passwords are bcrypt hashes, never plain text.';

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expiry (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Server-side sessions. The cookie holds a random token; this table stores its SHA-256 hash.';

CREATE TABLE IF NOT EXISTS movies (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tmdb_id       INT UNSIGNED NOT NULL,
  title         VARCHAR(255) NOT NULL,
  overview      TEXT NOT NULL,
  release_year  SMALLINT UNSIGNED NULL,
  runtime       SMALLINT UNSIGNED NULL,
  poster_path   VARCHAR(255) NULL,
  backdrop_path VARCHAR(255) NULL,
  vote_average  DECIMAL(3,1) UNSIGNED NOT NULL DEFAULT 0.0,
  vote_count    INT UNSIGNED NOT NULL DEFAULT 0,
  popularity    DECIMAL(10,3) UNSIGNED NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_movies_tmdb (tmdb_id),
  KEY idx_movies_year (release_year),
  KEY idx_movies_rating (vote_average, vote_count),
  KEY idx_movies_popularity (popularity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Catalogue metadata imported from TMDB. Rows are independent of any one user.';

CREATE TABLE IF NOT EXISTS genres (
  id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tmdb_id INT UNSIGNED NOT NULL,
  name    VARCHAR(50) NOT NULL,
  UNIQUE KEY uq_genres_tmdb (tmdb_id),
  UNIQUE KEY uq_genres_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Lookup table for genres.';

CREATE TABLE IF NOT EXISTS movie_genres (
  movie_id INT UNSIGNED NOT NULL,
  genre_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (movie_id, genre_id),
  KEY idx_movie_genres_genre (genre_id),
  CONSTRAINT fk_movie_genres_movie FOREIGN KEY (movie_id) REFERENCES movies (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_movie_genres_genre FOREIGN KEY (genre_id) REFERENCES genres (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Many-to-many join between films and genres.';

CREATE TABLE IF NOT EXISTS ratings (
  user_id    INT UNSIGNED NOT NULL,
  movie_id   INT UNSIGNED NOT NULL,
  score      TINYINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  KEY idx_ratings_movie (movie_id),
  CONSTRAINT chk_ratings_score CHECK (score BETWEEN 1 AND 10),
  CONSTRAINT fk_ratings_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_ratings_movie FOREIGN KEY (movie_id) REFERENCES movies (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='One 1 to 10 score per member per film. The recommendation queries read this table.';

CREATE TABLE IF NOT EXISTS watchlist (
  user_id    INT UNSIGNED NOT NULL,
  movie_id   INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id),
  KEY idx_watchlist_movie (movie_id),
  CONSTRAINT fk_watchlist_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_watchlist_movie FOREIGN KEY (movie_id) REFERENCES movies (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Films a member has saved to watch later.';
