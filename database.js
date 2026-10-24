
const Database = require("better-sqlite3");
const path = require("path");

const dbPath = process.env.DB_PATH ||
  path.join(__dirname, "socialfeed.db");

const db = new Database(dbPath);

// Create the database file
const db = new Database("socialfeed.db");

// Prepare the database
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    avatar TEXT
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    text TEXT,
    image_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    PRIMARY KEY (user_id, post_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (post_id) REFERENCES posts(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (post_id) REFERENCES posts(id)
  );
`);

// Add sample users
const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (id, name, avatar)
  VALUES (?, ?, ?)
`);

insertUser.run(1, "John Amoo", "");
insertUser.run(2, "Anna Smith", "");
insertUser.run(3, "Mike Johnson", "");
insertUser.run(4, "Sara Wilson", "");

// Add sample posts if the feed is empty
const postCount = db.prepare(
  "SELECT COUNT(*) AS total FROM posts"
).get().total;

if (postCount === 0) {
  const insertPost = db.prepare(`
    INSERT INTO posts (user_id, text, image_url)
    VALUES (?, ?, ?)
  `);

  insertPost.run(
    2,
    "Good vibes! Hope everyone is having a wonderful day.",
    ""
  );

  insertPost.run(
    3,
    "Learning something new every day is a great habit.",
    ""
  );

  insertPost.run(
    4,
    "Taking a moment to appreciate the beautiful things in life.",
    ""
  );
}

module.exports = db;
