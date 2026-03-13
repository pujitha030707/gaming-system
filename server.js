const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'gamesystem_secret_key_2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// ─── DATABASE CONFIG ───────────────────────────────────────────────────────────
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Pujitha@123',         // ← change to your MySQL password
  database: 'gamesystem',
  waitForConnections: true,
  connectionLimit: 10
};

let pool;
async function getPool() {
  if (!pool) pool = mysql.createPool(dbConfig);
  return pool;
}

// ─── AUTH MIDDLEWARE ───────────────────────────────────────────────────────────
const requireAuth = (req, res, next) => {
  if (req.session && req.session.userId) return next();
  res.status(401).json({ error: 'Unauthorized' });
};

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────
app.post('/auth/signup', async (req, res) => {
  try {
    const { username, email, password, full_name } = req.body;
    if (!username || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    const db = await getPool();
    const [existing] = await db.query('SELECT id FROM admin_users WHERE username=? OR email=?', [username, email]);
    if (existing.length > 0) return res.status(400).json({ error: 'Username or email already exists' });
    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query('INSERT INTO admin_users (username, email, password_hash, full_name) VALUES (?,?,?,?)', [username, email, hash, full_name || username]);
    req.session.userId = result.insertId;
    req.session.username = username;
    res.json({ success: true, username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM admin_users WHERE username=? OR email=?', [username, username]);
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, username: user.username });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/auth/me', (req, res) => {
  if (req.session.userId) res.json({ loggedIn: true, username: req.session.username });
  else res.json({ loggedIn: false });
});

// ─── GAMES ────────────────────────────────────────────────────────────────────
app.get('/games', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT g.*, gt.type_name FROM games g
      LEFT JOIN game_types gt ON g.type_id = gt.type_id
      ORDER BY g.game_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-game', requireAuth, async (req, res) => {
  try {
    const { title, type_id, dev_name, release_date, price, description } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO games (title, type_id, dev_name, release_date, price, description) VALUES (?,?,?,?,?,?)',
      [title, type_id, dev_name, release_date || null, price || 0, description || '']
    );
    const [rows] = await db.query('SELECT g.*, gt.type_name FROM games g LEFT JOIN game_types gt ON g.type_id=gt.type_id WHERE g.game_id=?', [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/games/:id', requireAuth, async (req, res) => {
  try {
    const { title, type_id, dev_name, release_date, price, description } = req.body;
    const db = await getPool();
    await db.query('UPDATE games SET title=?,type_id=?,dev_name=?,release_date=?,price=?,description=? WHERE game_id=?',
      [title, type_id, dev_name, release_date || null, price, description, req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/games/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM games WHERE game_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── GAME TYPES ───────────────────────────────────────────────────────────────
app.get('/game-types', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM game_types ORDER BY type_id');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-game-type', requireAuth, async (req, res) => {
  try {
    const { type_name, description } = req.body;
    const db = await getPool();
    const [result] = await db.query('INSERT INTO game_types (type_name, description) VALUES (?,?)', [type_name, description || '']);
    const [rows] = await db.query('SELECT * FROM game_types WHERE type_id=?', [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/game-types/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM game_types WHERE type_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── PLAYERS ──────────────────────────────────────────────────────────────────
app.get('/players', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM players ORDER BY player_id DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-player', requireAuth, async (req, res) => {
  try {
    const { username, full_name, country, is_premium, email } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO players (username, full_name, country, is_premium, email) VALUES (?,?,?,?,?)',
      [username, full_name, country, is_premium || 0, email || '']
    );
    const [rows] = await db.query('SELECT * FROM players WHERE player_id=?', [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/players/:id', requireAuth, async (req, res) => {
  try {
    const { username, full_name, country, is_premium, email } = req.body;
    const db = await getPool();
    await db.query('UPDATE players SET username=?,full_name=?,country=?,is_premium=?,email=? WHERE player_id=?',
      [username, full_name, country, is_premium, email, req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/players/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM players WHERE player_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── PLATFORMS ────────────────────────────────────────────────────────────────
app.get('/platforms', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM platforms ORDER BY platform_id DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-platform', requireAuth, async (req, res) => {
  try {
    const { platform_name, manufacturer, release_year } = req.body;
    const db = await getPool();
    const [result] = await db.query('INSERT INTO platforms (platform_name, manufacturer, release_year) VALUES (?,?,?)',
      [platform_name, manufacturer || '', release_year || null]);
    const [rows] = await db.query('SELECT * FROM platforms WHERE platform_id=?', [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/platforms/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM platforms WHERE platform_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── ORDERS ───────────────────────────────────────────────────────────────────
app.get('/orders', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT o.*, p.username, g.title,
             pl.platform_name
      FROM orders o
      LEFT JOIN players p ON o.player_id=p.player_id
      LEFT JOIN games g ON o.game_id=g.game_id
      LEFT JOIN platforms pl ON o.platform_id=pl.platform_id
      ORDER BY o.order_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-order', requireAuth, async (req, res) => {
  try {
    const { player_id, game_id, platform_id, amount_paid, payment_method } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO orders (player_id, game_id, platform_id, amount_paid, amount, payment_method, status) VALUES (?,?,?,?,?,?,?)',
      [player_id, game_id, platform_id || null, amount_paid, amount_paid, payment_method, 'Completed']
    );
    const [rows] = await db.query(`
      SELECT o.*, p.username, g.title, pl.platform_name
      FROM orders o
      LEFT JOIN players p ON o.player_id=p.player_id
      LEFT JOIN games g ON o.game_id=g.game_id
      LEFT JOIN platforms pl ON o.platform_id=pl.platform_id
      WHERE o.order_id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/orders/:id', requireAuth, async (req, res) => {
  try {
    const { status, payment_method } = req.body;
    const db = await getPool();
    await db.query('UPDATE orders SET status=?, payment_method=? WHERE order_id=?', [status, payment_method, req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/orders/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM orders WHERE order_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── ACHIEVEMENTS ─────────────────────────────────────────────────────────────
app.get('/achievements', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT a.*, g.title AS game_title FROM achievements a
      LEFT JOIN games g ON a.game_id=g.game_id
      ORDER BY a.achievement_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-achievement', requireAuth, async (req, res) => {
  try {
    const { achievement_name, game_id, points, description } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO achievements (achievement_name, game_id, points, description) VALUES (?,?,?,?)',
      [achievement_name, game_id || null, points || 0, description || '']
    );
    const [rows] = await db.query(`
      SELECT a.*, g.title AS game_title FROM achievements a
      LEFT JOIN games g ON a.game_id=g.game_id WHERE a.achievement_id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/achievements/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM achievements WHERE achievement_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── PLAYER ACHIEVEMENTS ──────────────────────────────────────────────────────
app.get('/player-achievements', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT pa.*, p.username, a.achievement_name, a.points
      FROM player_achievements pa
      LEFT JOIN players p ON pa.player_id=p.player_id
      LEFT JOIN achievements a ON pa.achievement_id=a.achievement_id
      ORDER BY pa.id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-player-achievement', requireAuth, async (req, res) => {
  try {
    const { player_id, achievement_id } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO player_achievements (player_id, achievement_id, earned_at) VALUES (?,?,NOW())',
      [player_id, achievement_id]
    );
    const [rows] = await db.query(`
      SELECT pa.*, p.username, a.achievement_name, a.points
      FROM player_achievements pa
      LEFT JOIN players p ON pa.player_id=p.player_id
      LEFT JOIN achievements a ON pa.achievement_id=a.achievement_id
      WHERE pa.id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/player-achievements/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM player_achievements WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── REVIEWS ──────────────────────────────────────────────────────────────────
app.get('/reviews', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT r.*, p.username, g.title AS game_title FROM reviews r
      LEFT JOIN players p ON r.player_id=p.player_id
      LEFT JOIN games g ON r.game_id=g.game_id
      ORDER BY r.review_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-review', requireAuth, async (req, res) => {
  try {
    const { player_id, game_id, rating, review_text } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO reviews (player_id, game_id, rating, review_text) VALUES (?,?,?,?)',
      [player_id, game_id, rating, review_text || '']
    );
    const [rows] = await db.query(`
      SELECT r.*, p.username, g.title AS game_title FROM reviews r
      LEFT JOIN players p ON r.player_id=p.player_id
      LEFT JOIN games g ON r.game_id=g.game_id WHERE r.review_id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/reviews/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM reviews WHERE review_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── TOURNAMENTS ──────────────────────────────────────────────────────────────
app.get('/tournaments', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT t.*, g.title AS game_title FROM tournaments t
      LEFT JOIN games g ON t.game_id=g.game_id
      ORDER BY t.tournament_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-tournament', requireAuth, async (req, res) => {
  try {
    const { tournament_name, game_id, start_date, end_date, prize_pool, max_players } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO tournaments (tournament_name, game_id, start_date, end_date, prize_pool, max_players, status) VALUES (?,?,?,?,?,?,?)',
      [tournament_name, game_id || null, start_date || null, end_date || null, prize_pool || 0, max_players || 0, 'Upcoming']
    );
    const [rows] = await db.query(`
      SELECT t.*, g.title AS game_title FROM tournaments t
      LEFT JOIN games g ON t.game_id=g.game_id WHERE t.tournament_id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/tournaments/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM tournaments WHERE tournament_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── WISHLISTS ────────────────────────────────────────────────────────────────
app.get('/wishlists', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT w.*, p.username, g.title AS game_title, g.price FROM wishlists w
      LEFT JOIN players p ON w.player_id=p.player_id
      LEFT JOIN games g ON w.game_id=g.game_id
      ORDER BY w.wishlist_id DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/add-wishlist', requireAuth, async (req, res) => {
  try {
    const { player_id, game_id } = req.body;
    const db = await getPool();
    const [result] = await db.query(
      'INSERT INTO wishlists (player_id, game_id, added_at) VALUES (?,?,NOW())',
      [player_id, game_id]
    );
    const [rows] = await db.query(`
      SELECT w.*, p.username, g.title AS game_title, g.price FROM wishlists w
      LEFT JOIN players p ON w.player_id=p.player_id
      LEFT JOIN games g ON w.game_id=g.game_id WHERE w.wishlist_id=?`, [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/wishlists/:id', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    await db.query('DELETE FROM wishlists WHERE wishlist_id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── STATS ────────────────────────────────────────────────────────────────────
app.get('/stats', requireAuth, async (req, res) => {
  try {
    const db = await getPool();
    const [[{ games }]] = await db.query('SELECT COUNT(*) AS games FROM games');
    const [[{ players }]] = await db.query('SELECT COUNT(*) AS players FROM players');
    const [[{ platforms }]] = await db.query('SELECT COUNT(*) AS platforms FROM platforms');
    const [[{ types }]] = await db.query('SELECT COUNT(*) AS types FROM game_types');
    const [[{ orders }]] = await db.query('SELECT COUNT(*) AS orders FROM orders');
    const [[{ revenue }]] = await db.query('SELECT COALESCE(SUM(amount_paid),0) AS revenue FROM orders');
    const [[{ achievements }]] = await db.query('SELECT COUNT(*) AS achievements FROM achievements');
    const [[{ tournaments }]] = await db.query('SELECT COUNT(*) AS tournaments FROM tournaments');
    res.json({ games, players, platforms, types, orders, revenue, achievements, tournaments });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── SERVE INDEX ──────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🎮 GameSystem running on http://localhost:${PORT}`));