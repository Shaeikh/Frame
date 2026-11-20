-- DCL (access control). One example of each command.
-- Run as a MySQL admin. The app connects as movie_app (see .env).
GRANT SELECT, INSERT, UPDATE, DELETE ON movie_recommendation.* TO 'movie_app'@'localhost';
REVOKE DROP ON movie_recommendation.* FROM 'movie_app'@'localhost';
