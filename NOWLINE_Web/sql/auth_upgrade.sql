-- Run once after nowline_web.sql (safe to rerun). No existing account or donation is deleted.
USE nowline_web;
CREATE TABLE IF NOT EXISTS auth_accounts (
 user_id INT PRIMARY KEY,
 provider ENUM('password','google','apple') NOT NULL,
 provider_subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
 email_verified_at DATETIME NULL,
 UNIQUE KEY uq_auth_subject (provider,provider_subject),
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
-- Existing users without an auth_accounts row retain their original password login.
CREATE TABLE IF NOT EXISTS auth_tokens (
 token_hash CHAR(64) PRIMARY KEY,
 user_id INT NOT NULL,
 purpose ENUM('verify','reset') NOT NULL,
 expires_at DATETIME NOT NULL,
 INDEX(user_id,purpose),
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS auth_oauth_states (
 state_hash CHAR(64) PRIMARY KEY,
 browser_hash CHAR(64) NOT NULL,
 provider ENUM('google','apple') NOT NULL,
 nonce CHAR(64) NOT NULL,
 verifier VARCHAR(128) NOT NULL,
 remember_me BOOLEAN NOT NULL,
 delete_user_id INT NULL,
 session_hash CHAR(64) NULL,
 expires_at DATETIME NOT NULL,
 FOREIGN KEY(delete_user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
-- Preserve donation records and public totals when an account is deleted.
-- Discover the existing constraint name instead of assuming donations_ibfk_1.
SET @old_fk = (SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='donations' AND COLUMN_NAME='user_id'
 AND REFERENCED_TABLE_NAME='users' LIMIT 1);
SET @already = (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS
 WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='donations' AND CONSTRAINT_NAME=@old_fk AND DELETE_RULE='SET NULL');
SET @ddl = IF(@already>0, 'SELECT ''Donation deletion relationship already upgraded''',
 CONCAT('ALTER TABLE donations ', IF(@old_fk IS NULL,'',CONCAT('DROP FOREIGN KEY `',REPLACE(@old_fk,'`','``'),'`, ')),
 'MODIFY user_id INT NULL, ADD CONSTRAINT fk_donations_user_delete FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE SET NULL'));
PREPARE upgrade_stmt FROM @ddl;
EXECUTE upgrade_stmt;
DEALLOCATE PREPARE upgrade_stmt;
