-- TCL (transaction control): COMMIT, ROLLBACK and SAVEPOINT, one example each.
-- autocommit is off so each statement joins the open transaction.
SET autocommit = 0;

-- COMMIT: save the change permanently.
INSERT INTO watchlist (user_id, movie_id) VALUES (1, 1);
COMMIT;

-- SAVEPOINT: mark a point inside the transaction.
INSERT INTO ratings (user_id, movie_id, score) VALUES (1, 1, 8);
SAVEPOINT after_rating;

-- ROLLBACK: undo everything since the last COMMIT (here, the rating).
ROLLBACK;

SET autocommit = 1;
