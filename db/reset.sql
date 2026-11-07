-- Drop every table in dependency order, then run schema.sql again.
-- WARNING: this removes all users, ratings and watchlists too.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS watchlist;
DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS movie_genres;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS movies;
DROP TABLE IF EXISTS genres;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;
