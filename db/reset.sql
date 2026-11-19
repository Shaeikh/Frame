-- Drops the view and every table (users, ratings and watchlists too). Run schema.sql afterwards.
DROP VIEW IF EXISTS movie_details;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS watchlist, ratings, movie_genres, sessions, movies, genres, users;
SET FOREIGN_KEY_CHECKS = 1;
