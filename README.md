# ⬡ GameSystem — Full Stack Gaming Management Platform

## 10 Entities
1. **Admin Users** — Login/Signup system
2. **Games** — Game catalog with types, pricing, descriptions
3. **Game Types** — Action, RPG, Sports, Puzzle, Strategy, etc.
4. **Players** — Player profiles with premium/free status
5. **Platforms** — PC, PS5, Xbox, Nintendo Switch, Mobile
6. **Orders** — Purchase orders with payment tracking
7. **Achievements** — In-game achievements with point values
8. **Player Achievements** — Maps earned achievements to players
9. **Reviews** — Star ratings + text reviews per player/game
10. **Tournaments** — Competitive events with prize pools
11. **Wishlists** — Player wishlists linking players to games

---

## Setup Instructions

### 1. Install MySQL and create the database
```bash
mysql -u root -p < setup.sql
```

### 2. Configure database credentials
Edit `server.js` and update `dbConfig`:
```js
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'YOUR_MYSQL_PASSWORD',   // ← change this
  database: 'gamesystem',
};
```

### 3. Install Node.js dependencies
```bash
npm install
```

### 4. Start the server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

### 5. Open in browser
```
http://localhost:3000
```

---

## Features
- 🔐 Login / Sign Up with bcrypt-hashed passwords
- 📊 Live dashboard with counts and total revenue
- 🎮 Game catalog with card view + search/filter
- 👥 Player management with premium status
- 🛒 Order management with status editing
- 🏆 Achievement system + award to players
- ⭐ Review system with star ratings
- 🎯 Tournament management
- 💝 Wishlist per player
- ✏️ Add / Delete for all entities
- 🔄 Real-time table updates (no page refresh)
- 🎨 Cyberpunk/neon UI with animated grid background

---

## File Structure
```
gamesystem/
├── server.js          ← Express backend (all API routes)
├── setup.sql          ← MySQL schema + seed data
├── package.json
└── public/
    └── index.html     ← Single-page frontend
```
cd "C:\Users\pujit\OneDrive\Documents\Desktop\gaming-system"
node server.js