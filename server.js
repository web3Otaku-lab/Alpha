// ============================================================
//  ALPHA — the server
//  This file runs the website: it serves the page and handles
//  saving/liking posts. No installations needed — just: node server.js
// ============================================================

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'posts.json');
const PAGE_FILE = path.join(__dirname, 'index.html');

const CATEGORIES = ['Crypto', 'Finance', 'Tech', 'Business', 'Career', 'Life', 'Health', 'Other'];

// ------------------------------------------------------------
// Seed posts: shown the first time the site starts, so the
// feed is never empty. They get saved into posts.json.
// ------------------------------------------------------------
const SEED_POSTS = [
  {
    id: 'seed-1',
    author: 'kemi',
    title: 'The 5-minute rule before you hit buy on anything',
    body: 'Wait five minutes after you feel the urge to buy. If you still want it after five minutes, check if it’s something you’ll use in the next 30 days. Saved me from half my impulse purchases this year.',
    category: 'Life',
    likes: 42,
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
  },
  {
    id: 'seed-2',
    author: 'tunde.dev',
    title: 'Ctrl+Shift+T is the tab you closed by accident',
    body: 'Most people know this, but the one almost nobody knows: Ctrl+Shift+T reopens closed tabs AND restores your whole session after a crash. Keep tapping it to walk further back in history.',
    category: 'Tech',
    likes: 67,
    createdAt: Date.now() - 1000 * 60 * 60 * 19,
  },
  {
    id: 'seed-3',
    author: 'ada',
    title: 'Ask for the price in writing before you say yes to anything',
    body: 'Verbal quotes drift. Whether it’s a landlord, a contractor, or a freelancer — a one-line message confirming the price and scope has saved me every single time there was a "misunderstanding" later.',
    category: 'Business',
    likes: 88,
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'seed-4',
    author: 'sam',
    title: 'Set a "boredom list" instead of a to-do list',
    body: 'When you’re bored, you pick the worst options. Keep a short list of 5-minute tasks you can do on autopilot (organise downloads, clear your inbox, refill water). Boredom then becomes useful instead of expensive.',
    category: 'Life',
    likes: 35,
    createdAt: Date.now() - 1000 * 60 * 60 * 7,
  },
  {
    id: 'seed-5',
    author: 'zoe',
    title: 'Read the last line of job postings first',
    body: 'Salary, location and work model are almost always at the bottom. Scanning there first saves you from applying to 10 roles that were never going to fit.',
    category: 'Career',
    likes: 51,
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
  },
];

// ------------------------------------------------------------
// Data helpers (posts live in posts.json next to this file)
// ------------------------------------------------------------
function loadPosts() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    // First run: create the file from the seed posts
    savePosts(SEED_POSTS);
    return [...SEED_POSTS];
  }
}

function savePosts(posts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
}

let posts = loadPosts();

// ------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------
function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req, limit = 50 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ------------------------------------------------------------
// The server
// ------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const method = req.method;

  // ---- API: list posts ----
  if (method === 'GET' && url.pathname === '/api/posts') {
    const sorted = [...posts].sort((a, b) => b.createdAt - a.createdAt);
    return sendJSON(res, 200, sorted);
  }

  // ---- API: create a post ----
  if (method === 'POST' && url.pathname === '/api/posts') {
    let payload;
    try {
      payload = JSON.parse((await readBody(req)) || '{}');
    } catch {
      return sendJSON(res, 400, { error: 'Invalid JSON' });
    }

    const title = String(payload.title || '').trim();
    const body = String(payload.body || '').trim();
    const author = String(payload.author || '').trim() || 'anonymous';
    const category = String(payload.category || 'Other').trim();

    if (title.length < 3) return sendJSON(res, 400, { error: 'Title needs at least 3 characters.' });
    if (title.length > 140) return sendJSON(res, 400, { error: 'Title is too long (max 140).' });
    if (body.length < 10) return sendJSON(res, 400, { error: 'Your alpha needs at least 10 characters.' });
    if (body.length > 3000) return sendJSON(res, 400, { error: 'Too long (max 3000 characters).' });
    if (author.length > 40) return sendJSON(res, 400, { error: 'Name too long (max 40).' });
    if (!CATEGORIES.includes(category)) return sendJSON(res, 400, { error: 'Unknown category.' });

    const post = {
      id: newId(),
      author: author.toLowerCase() === 'anonymous' ? 'anonymous' : author,
      title,
      body,
      category,
      likes: 0,
      createdAt: Date.now(),
    };
    posts.push(post);
    savePosts(posts);
    return sendJSON(res, 201, post);
  }

  // ---- API: like a post ----
  const likeMatch = url.pathname.match(/^\/api\/posts\/([\w-]+)\/like$/);
  if (method === 'POST' && likeMatch) {
    const post = posts.find((p) => p.id === likeMatch[1]);
    if (!post) return sendJSON(res, 404, { error: 'Post not found.' });
    post.likes += 1;
    savePosts(posts);
    return sendJSON(res, 200, { likes: post.likes });
  }

  // ---- Everything else: serve the page ----
  if (method === 'GET') {
    const html = fs.readFileSync(PAGE_FILE, 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  sendJSON(res, 404, { error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`ALPHA is live → http://localhost:${PORT}`);
});
