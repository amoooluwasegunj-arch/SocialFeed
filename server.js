
const express = require("express");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

// Allow the server to receive JSON data
app.use(express.json({ limit: "20kb" }));

// Serve index.html, style.css and script.js
app.use(express.static(__dirname));

// Get posts, authors, likes and comments
app.get("/api/posts", (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT
        posts.id,
        posts.text,
        posts.image_url AS imageUrl,
        posts.created_at AS createdAt,
        users.id AS userId,
        users.name AS author,
        (SELECT COUNT(*) FROM likes
         WHERE likes.post_id = posts.id) AS likesCount,
        (SELECT COUNT(*) FROM comments
         WHERE comments.post_id = posts.id) AS commentsCount
      FROM posts
      JOIN users ON users.id = posts.user_id
      ORDER BY posts.id DESC
    `).all();

    const getComments = db.prepare(`
      SELECT comments.id, comments.text,
             comments.created_at AS createdAt,
             users.name AS author
      FROM comments
      JOIN users ON users.id = comments.user_id
      WHERE comments.post_id = ?
      ORDER BY comments.id ASC
    `);

    const result = posts.map(post => ({
      ...post,
      comments: getComments.all(post.id)
    }));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load posts." });
  }
});

// Create a new post
app.post("/api/posts", (req, res) => {
  const text = typeof req.body.text === "string"
    ? req.body.text.trim()
    : "";

  const imageUrl = typeof req.body.imageUrl === "string"
    ? req.body.imageUrl.trim()
    : "";

  if (!text && !imageUrl) {
    return res.status(400).json({
      error: "Write something or provide an image URL."
    });
  }

  if (text.length > 2000) {
    return res.status(400).json({
      error: "Your post must be 2000 characters or fewer."
    });
  }

  if (imageUrl) {
    try {
      const url = new URL(imageUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid URL protocol");
      }
    } catch {
      return res.status(400).json({
        error: "Please provide a valid image URL."
      });
    }
  }

  try {
    const result = db.prepare(`
      INSERT INTO posts (user_id, text, image_url)
      VALUES (?, ?, ?)
    `).run(1, text, imageUrl || null);

    const post = db.prepare(`
      SELECT posts.id, posts.text,
             posts.image_url AS imageUrl,
             posts.created_at AS createdAt,
             users.name AS author
      FROM posts
      JOIN users ON users.id = posts.user_id
      WHERE posts.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      ...post,
      likesCount: 0,
      commentsCount: 0,
      comments: []
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not create post." });
  }
});

// Like or unlike a post
app.post("/api/posts/:id/like", (req, res) => {
  const postId = Number(req.params.id);

  if (!Number.isInteger(postId) || postId < 1) {
    return res.status(400).json({ error: "Invalid post ID." });
  }

  try {
    const post = db.prepare(
      "SELECT id FROM posts WHERE id = ?"
    ).get(postId);

    if (!post) {
      return res.status(404).json({ error: "Post not found." });
    }

    const existingLike = db.prepare(`
      SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?
    `).get(1, postId);

    let liked;

    if (existingLike) {
      db.prepare(`
        DELETE FROM likes WHERE user_id = ? AND post_id = ?
      `).run(1, postId);
      liked = false;
    } else {
      db.prepare(`
        INSERT INTO likes (user_id, post_id) VALUES (?, ?)
      `).run(1, postId);
      liked = true;
    }

    const likesCount = db.prepare(`
      SELECT COUNT(*) AS total FROM likes WHERE post_id = ?
    `).get(postId).total;

    res.json({ liked, likesCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update like." });
  }
});

// Add a comment
app.post("/api/posts/:id/comments", (req, res) => {
  const postId = Number(req.params.id);
  const text = typeof req.body.text === "string"
    ? req.body.text.trim()
    : "";

  if (!Number.isInteger(postId) || postId < 1) {
    return res.status(400).json({ error: "Invalid post ID." });
  }

  if (!text || text.length > 300) {
    return res.status(400).json({
      error: "A comment is required (maximum 300 characters)."
    });
  }

  try {
    const post = db.prepare(
      "SELECT id FROM posts WHERE id = ?"
    ).get(postId);

    if (!post) {
      return res.status(404).json({ error: "Post not found." });
    }

    const result = db.prepare(`
      INSERT INTO comments (user_id, post_id, text)
      VALUES (?, ?, ?)
    `).run(1, postId, text);

    const comment = db.prepare(`
      SELECT comments.id, comments.text,
             comments.created_at AS createdAt,
             users.name AS author
      FROM comments
      JOIN users ON users.id = comments.user_id
      WHERE comments.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(comment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not add comment." });
  }
});

// Handle unknown API requests
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// Start the server
app.listen(PORT, () => {
  console.log(`SocialFeed server running at http://localhost:${PORT}`);
});
