CREATE DATABASE IF NOT EXISTS nowline_web CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nowline_web;

CREATE TABLE IF NOT EXISTS users (
 user_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
 token_hash CHAR(64) PRIMARY KEY, user_id INT NOT NULL, expires_at DATETIME NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS articles (
 article_id INT AUTO_INCREMENT PRIMARY KEY, url VARCHAR(700) NOT NULL UNIQUE,
 title VARCHAR(500) NOT NULL, description TEXT, source VARCHAR(180) NOT NULL,
 image_url TEXT, published_at VARCHAR(40) NOT NULL, fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS article_topics (
 article_id INT NOT NULL, topic VARCHAR(30) NOT NULL, PRIMARY KEY(article_id,topic),
 FOREIGN KEY(article_id) REFERENCES articles(article_id) ON DELETE CASCADE,
 INDEX(topic)
);

CREATE TABLE IF NOT EXISTS bookmarks (
 user_id INT NOT NULL, article_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id,article_id), FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE,
 FOREIGN KEY(article_id) REFERENCES articles(article_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS favorites (
 user_id INT NOT NULL, article_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id,article_id), FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE,
 FOREIGN KEY(article_id) REFERENCES articles(article_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS donations (
 donation_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL,
 article_id INT NULL, amount_paise INT NOT NULL CHECK(amount_paise BETWEEN 1000 AND 10000000),
 method ENUM('checkout','qr') NOT NULL, mode ENUM('test','live') NOT NULL,
 status ENUM('pending','paid','failed') NOT NULL DEFAULT 'pending',
 order_id VARCHAR(100) UNIQUE, qr_id VARCHAR(100) UNIQUE, payment_id VARCHAR(100) UNIQUE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, paid_at DATETIME NULL,
 FOREIGN KEY(user_id) REFERENCES users(user_id), FOREIGN KEY(article_id) REFERENCES articles(article_id)
);

CREATE TABLE IF NOT EXISTS coverage_actions (
 action_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, article_id INT NULL,
 action_type VARCHAR(30) NOT NULL, option_value VARCHAR(100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE,
 FOREIGN KEY(article_id) REFERENCES articles(article_id) ON DELETE SET NULL
);

-- Query examples for viva (read-only):
-- SELECT u.name, COUNT(d.donation_id) AS payments, COALESCE(SUM(d.amount_paise),0)/100 AS total_rupees FROM users u LEFT JOIN donations d ON u.user_id=d.user_id AND d.status='paid' AND d.mode='test' GROUP BY u.user_id,u.name;
-- SELECT action_type, COUNT(*) AS clicks FROM coverage_actions GROUP BY action_type ORDER BY clicks DESC;
-- Additional DBMS viva queries (copy individually into Workbench, not required for setup):
-- SELECT * FROM articles WHERE published_at LIKE '2026-%' ORDER BY published_at DESC;
-- SELECT a.title, COUNT(b.user_id) AS saved_count FROM articles a JOIN bookmarks b ON a.article_id=b.article_id GROUP BY a.article_id,a.title HAVING COUNT(b.user_id)>=1;
-- SELECT name FROM users WHERE user_id IN (SELECT user_id FROM donations WHERE status='paid');
-- SELECT u.name,c.action_type,c.option_value,c.created_at FROM coverage_actions c JOIN users u ON c.user_id=u.user_id ORDER BY c.created_at DESC;
