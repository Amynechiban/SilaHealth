-- STEP 5: one MySQL account for the whole Node app.
-- Roles (admin, doctor, patient, guardian) are checked in Node, not by MySQL.
-- Change the password here BEFORE running, and put the same one in .env.
CREATE USER IF NOT EXISTS 'sila_web'@'localhost' IDENTIFIED BY 'password';
GRANT SELECT, INSERT, UPDATE, DELETE ON SilaHealthWeb.* TO 'sila_web'@'localhost';
