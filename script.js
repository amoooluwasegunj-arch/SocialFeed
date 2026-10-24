
const postsContainer = document.getElementById("postsContainer");
const postForm = document.getElementById("postForm");
const postText = document.getElementById("postText");
const imageUrl = document.getElementById("imageUrl");
const searchInput = document.getElementById("searchInput");
const postMessage = document.getElementById("postMessage");
const feedMessage = document.getElementById("feedMessage");
const characterCount = document.getElementById("characterCount");
const postCount = document.getElementById("postCount");
const refreshButton = document.getElementById("refreshButton");

let allPosts = [];
const likedPostIds = new Set();

// Send a request to the backend
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data;
}

// Escape user-provided text before displaying it as HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Display a date in a readable format
function formatDate(value) {
  if (!value) return "Recently";

  const date = new Date(
    value.includes("Z") ? value : value.replace(" ", "T") + "Z"
  );

  if (Number.isNaN(date.getTime())) return "Recently";

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

// Load posts from the backend database
async function loadPosts() {
  feedMessage.textContent = "Loading posts...";
  feedMessage.className = "message";

  try {
    allPosts = await apiRequest("/api/posts");
    renderPosts();
  } catch (error) {
    feedMessage.textContent = error.message;
    feedMessage.className = "message error";
  }
}

// Render posts on the page
function renderPosts() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  const filteredPosts = allPosts.filter(post => {
    const text = `${post.author} ${post.text || ""}`.toLowerCase();
    return text.includes(searchTerm);
  });

  postCount.textContent = allPosts.length;

  if (filteredPosts.length === 0) {
    postsContainer.innerHTML = `
      <div class="empty-state">
        <h3>No posts found</h3>
        <p>Try another search or create a new post.</p>
      </div>
    `;

    feedMessage.textContent = "";
    return;
  }

  feedMessage.textContent = "";

  postsContainer.innerHTML = filteredPosts.map(post => {
    const author = escapeHTML(post.author || "Community member");
    const text = escapeHTML(post.text || "");
    const initial = escapeHTML(
      (post.author || "U").trim().charAt(0).toUpperCase()
    );
    const time = escapeHTML(formatDate(post.createdAt));
    const likes = Number(post.likesCount) || 0;
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const isLiked = likedPostIds.has(Number(post.id));

    // Only display ordinary HTTP or HTTPS image links
    let imageHTML = "";

    if (post.imageUrl) {
      try {
        const image = new URL(post.imageUrl, window.location.origin);

        if (["http:", "https:"].includes(image.protocol)) {
          imageHTML = `
            <img
              class="post-image"
              src="${escapeHTML(image.href)}"
              alt="Image shared in this post"
              loading="lazy"
            >
          `;
        }
      } catch {
        imageHTML = "";
      }
    }

    const commentsHTML = comments.map(comment => `
      <div class="comment">
        <strong>${escapeHTML(comment.author)}</strong>
        ${escapeHTML(comment.text)}
      </div>
    `).join("");

    return `
      <article class="post-card card" data-post-id="${Number(post.id)}">

        <div class="post-header">
          <div class="avatar">${initial}</div>
          <div>
            <p class="post-author">${author}</p>
            <time class="post-time">${time}</time>
          </div>
        </div>

        ${text ? `<p class="post-text">${text}</p>` : ""}

        ${imageHTML}

        <div class="post-stats">
          <span>♥ ${likes} likes</span>
          <span>${comments.length} comments</span>
        </div>

        <div class="post-actions">
          <button
            type="button"
            class="action-button ${isLiked ? "liked" : ""}"
            data-action="like"
            aria-pressed="${isLiked}"
          >
            ${isLiked ? "♥ Liked" : "♡ Like"}
          </button>

          <button
            type="button"
            class="action-button"
            data-action="focus-comment"
          >
            ▢ Comment
          </button>

          <button
            type="button"
            class="action-button"
            data-action="share"
          >
            ↗ Share
          </button>
        </div>

        <div class="comment-list">${commentsHTML}</div>

        <form class="comment-form">
          <label class="sr-only">Write a comment</label>
          <input
            name="comment"
            maxlength="300"
            placeholder="Write a comment..."
            required
          >
          <button type="submit">Send</button>
        </form>

      </article>
    `;
  }).join("");
}

// Publish a post
postForm.addEventListener("submit", async event => {
  event.preventDefault();

  const text = postText.value.trim();
  const image = imageUrl.value.trim();
  const submitButton = postForm.querySelector('button[type="submit"]');

  if (!text && !image) {
    postMessage.textContent = "Please write a post or enter an image URL.";
    postMessage.className = "message error";
    return;
  }

  submitButton.disabled = true;
  postMessage.textContent = "Publishing...";
  postMessage.className = "message";

  try {
    await apiRequest("/api/posts", {
      method: "POST",
      body: JSON.stringify({
        text,
        imageUrl: image
      })
    });

    postText.value = "";
    imageUrl.value = "";
    characterCount.textContent = "0 / 2000";

    postMessage.textContent = "Your post was published!";
    postMessage.className = "message success";

    searchInput.value = "";
    await loadPosts();

    document.getElementById("feed").scrollIntoView({
      behavior: "smooth"
    });
  } catch (error) {
    postMessage.textContent = error.message;
    postMessage.className = "message error";
  } finally {
    submitButton.disabled = false;
  }
});

// Update the character counter
postText.addEventListener("input", () => {
  characterCount.textContent = `${postText.value.length} / 2000`;
});

// Search posts
searchInput.addEventListener("input", renderPosts);

// Refresh the feed
refreshButton.addEventListener("click", loadPosts);

// Handle post buttons and comment forms
postsContainer.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const card = button.closest("[data-post-id]");
  if (!card) return;

  const postId = Number(card.dataset.postId);
  const action = button.dataset.action;

  if (action === "focus-comment") {
    card.querySelector('input[name="comment"]').focus();
    return;
  }

  if (action === "share") {
    const post = allPosts.find(item => Number(item.id) === postId);
    const shareText = `${post?.author || "Community member"} on SocialFeed: ${post?.text || ""}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "SocialFeed post",
          text: shareText,
          url: window.location.href
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        button.textContent = "Copied!";
      } else {
        window.prompt("Copy this post:", shareText);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Share failed:", error);
      }
    }

    return;
  }

  if (action === "like") {
    button.disabled = true;

    try {
      const result = await apiRequest(`/api/posts/${postId}/like`, {
        method: "POST",
        body: JSON.stringify({})
      });

      if (result.liked) {
        likedPostIds.add(postId);
      } else {
        likedPostIds.delete(postId);
      }

      await loadPosts();
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  }
});

// Submit a comment
postsContainer.addEventListener("submit", async event => {
  const form = event.target.closest(".comment-form");
  if (!form) return;

  event.preventDefault();

  const card = form.closest("[data-post-id]");
  const postId = Number(card.dataset.postId);
  const input = form.querySelector('input[name="comment"]');
  const text = input.value.trim();

  if (!text) return;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    await apiRequest(`/api/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ text })
    });

    await loadPosts();

    const updatedCard = postsContainer.querySelector(
      `[data-post-id="${postId}"]`
    );

    updatedCard?.querySelector('input[name="comment"]')?.focus();
  } catch (error) {
    alert(error.message);
  } finally {
    button.disabled = false;
  }
});

// Load the first batch of posts
loadPosts();
