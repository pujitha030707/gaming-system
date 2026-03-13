-- ============================================================
--  GAMESYSTEM DATABASE SETUP
--  Run this in MySQL: mysql -u root -p < setup.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS gamesystem;
USE gamesystem;

-- ─── ADMIN USERS (login/signup) ──────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  UNIQUE NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─── GAME TYPES ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS game_types (
  type_id     INT AUTO_INCREMENT PRIMARY KEY,
  type_name   VARCHAR(50) NOT NULL,
  description TEXT
);

INSERT IGNORE INTO game_types (type_id, type_name, description) VALUES
(1, 'Action',   'Fast-paced combat and reflexes'),
(2, 'RPG',      'Role-playing with deep stories'),
(3, 'Sports',   'Simulation of real-world sports'),
(4, 'Puzzle',   'Brain-teasing logic challenges'),
(5, 'Strategy', 'Tactical planning and resource management');

-- ─── PLATFORMS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platforms (
  platform_id   INT AUTO_INCREMENT PRIMARY KEY,
  platform_name VARCHAR(50) NOT NULL,
  manufacturer  VARCHAR(50),
  release_year  INT
);

INSERT IGNORE INTO platforms (platform_id, platform_name, manufacturer, release_year) VALUES
(1, 'PC',          'Various', 1981),
(2, 'PlayStation 5','Sony',   2020),
(3, 'Xbox Series X','Microsoft', 2020),
(4, 'Nintendo Switch','Nintendo', 2017),
(5, 'Mobile',      'Various', 2007);

-- ─── GAMES ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS games (
  game_id      INT AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(100) NOT NULL,
  type_id      INT,
  dev_name     VARCHAR(100),
  release_date DATE,
  price        DECIMAL(8,2) DEFAULT 0.00,
  description  TEXT,
  FOREIGN KEY (type_id) REFERENCES game_types(type_id) ON DELETE SET NULL
);

INSERT IGNORE INTO games (game_id, title, type_id, dev_name, release_date, price, description) VALUES
(1, 'Cyber Nexus',    1, 'NeonLabs',      '2024-01-15', 59.99, 'A futuristic action shooter in a neon-lit dystopia.'),
(2, 'Dragon Realm',   2, 'Mythic Studios', '2023-07-22', 49.99, 'An epic RPG with dragons and ancient magic.'),
(3, 'Speed Rush',     3, 'Turbo Games',   '2024-03-10', 39.99, 'High-octane racing simulation.'),
(4, 'Mind Maze',      4, 'BrainWorks',    '2023-11-05', 19.99, 'Intricate puzzle game with 500+ levels.'),
(5, 'Galaxy Command', 5, 'StarForge',     '2024-02-28', 44.99, 'Build and command your intergalactic empire.');

-- ─── PLAYERS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
  player_id  INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50) UNIQUE NOT NULL,
  full_name  VARCHAR(100),
  country    VARCHAR(50),
  email      VARCHAR(100),
  is_premium TINYINT(1) DEFAULT 0,
  joined_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO players (player_id, username, full_name, country, email, is_premium) VALUES
(1, 'xXShadowXx',  'Alex Johnson', 'USA',   'alex@mail.com',  1),
(2, 'DragonSlayer', 'Priya Sharma', 'India', 'priya@mail.com', 0),
(3, 'NeonRacer',   'Carlos Ruiz',  'Spain', 'carlos@mail.com',1);

-- ─── ORDERS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  order_id       INT AUTO_INCREMENT PRIMARY KEY,
  player_id      INT,
  game_id        INT,
  platform_id    INT,
  amount_paid    DECIMAL(8,2),
  payment_method VARCHAR(50),
  status         VARCHAR(50) DEFAULT 'Completed',
  amount         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ordered_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE SET NULL,
  FOREIGN KEY (game_id)   REFERENCES games(game_id)     ON DELETE SET NULL,
  FOREIGN KEY (platform_id) REFERENCES platforms(platform_id) ON DELETE SET NULL
);

-- ─── ACHIEVEMENTS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS achievements (
  achievement_id   INT AUTO_INCREMENT PRIMARY KEY,
  achievement_name VARCHAR(100) NOT NULL,
  game_id          INT,
  points           INT DEFAULT 0,
  description      TEXT,
  FOREIGN KEY (game_id) REFERENCES games(game_id) ON DELETE SET NULL
);

INSERT IGNORE INTO achievements (achievement_id, achievement_name, game_id, points, description) VALUES
(1, 'First Blood',   1, 50,  'Kill your first enemy in Cyber Nexus'),
(2, 'Dragon Tamer',  2, 200, 'Tame 10 dragons in Dragon Realm'),
(3, 'Speed Demon',   3, 100, 'Finish a race in under 60 seconds'),
(4, 'Puzzle Master', 4, 300, 'Complete all 500 levels in Mind Maze'),
(5, 'Galaxy Lord',   5, 500, 'Control 50 planets simultaneously');

-- ─── PLAYER ACHIEVEMENTS ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS player_achievements (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  player_id      INT,
  achievement_id INT,
  earned_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id)      REFERENCES players(player_id)           ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(achievement_id) ON DELETE CASCADE
);

-- ─── REVIEWS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  review_id   INT AUTO_INCREMENT PRIMARY KEY,
  player_id   INT,
  game_id     INT,
  rating      INT CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE SET NULL,
  FOREIGN KEY (game_id)   REFERENCES games(game_id)     ON DELETE SET NULL
);

-- ─── TOURNAMENTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tournaments (
  tournament_id   INT AUTO_INCREMENT PRIMARY KEY,
  tournament_name VARCHAR(100) NOT NULL,
  game_id         INT,
  start_date      DATE,
  end_date        DATE,
  prize_pool      DECIMAL(10,2) DEFAULT 0.00,
  max_players     INT DEFAULT 0,
  status          VARCHAR(50) DEFAULT 'Upcoming',
  FOREIGN KEY (game_id) REFERENCES games(game_id) ON DELETE SET NULL
);

-- ─── WISHLISTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlists (
  wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
  player_id   INT,
  game_id     INT,
  added_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE,
  FOREIGN KEY (game_id)   REFERENCES games(game_id)     ON DELETE CASCADE
);
