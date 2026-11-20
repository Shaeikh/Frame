-- TRIGGER: store every email in lower case, whatever the caller sends.
-- Creating triggers needs an admin account (binary logging is on), so run as root.
CREATE TRIGGER users_lowercase_email
BEFORE INSERT ON users
FOR EACH ROW SET NEW.email = LOWER(NEW.email);
