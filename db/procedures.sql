-- STORED PROCEDURE: add a film to a member's watchlist, or remove it if already saved.
-- Usage: CALL toggle_watchlist(1, 42);
DELIMITER //
CREATE PROCEDURE toggle_watchlist(IN p_user INT, IN p_movie INT)
BEGIN
  IF EXISTS (SELECT 1 FROM watchlist WHERE user_id = p_user AND movie_id = p_movie) THEN
    DELETE FROM watchlist WHERE user_id = p_user AND movie_id = p_movie;
  ELSE
    INSERT INTO watchlist (user_id, movie_id) VALUES (p_user, p_movie);
  END IF;
END//
DELIMITER ;
