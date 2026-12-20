# ALPHAS

> A place where people come and share all kinds of alpha.

## What is this?

A small community website where anyone can:

- **Post an alpha** — a trick, shortcut, or insight (no account needed)
- **Browse & search** the feed of shared alphas
- **Filter** by category (Crypto, Tech, Business, Life, ...)
- **Upvote** alphas they like

## Tech

Plain Node.js with zero dependencies — just two files:

| File | Role |
|---|---|
| `server.js` | Backend: serves the page, stores posts, handles likes |
| `index.html` | Frontend: design + interaction (all CSS/JS inline) |
| `posts.json` | Data: created automatically on first run |

## Run locally

```bash
npm start
# → http://localhost:3000
```

## Data

Posts are stored in `posts.json`. On free hosting with an ephemeral disk,
posts may reset when the service restarts or redeploys.
