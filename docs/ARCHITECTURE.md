# Architecture

## Public site

GitHub Pages serves the repository root. Each public destination has a full HTML document, one canonical URL, page metadata and a structured graph. The sitemap lists the public documents. Legacy project routes direct readers to the corresponding EOS program.

- Run `python scripts/sync_navigation.py` after editing the static menu. Navigation styles live in `navigation.css`. The shared header, directory previews, Earth film and scrolling use `main.js`. Page transitions use `movement.js` and respect reduced motion.
- `site.css` and `work.css` style the homepage. Other public pages use `atlas.css` and `atlas.js`. Aero Zen is served at `/devices/zen/`. Historic fit kit names and internal mesh identifiers remain unchanged to preserve download links.
- `assets/sonne-home/product.js` renders each device on a transparent WebGL canvas. The product image remains available when rendering fails or WebGL is disabled.
- `assets/sonne-home/cad.js` handles the parts viewer. Use `python scripts/device_models.py` with NumPy installed to rebuild the five additional meshes. The original glasses mesh is retained.
- `devices/development/` and `releases/hardware/` describe bench studies and fit kits. The two wearable concepts still require engineering and fit validation.
- `store/` serves print files. There is no payment flow or hardware inventory.

## Lyfe

`lyfe/desk.js` links the workspace to Aero. The product page at `/focus/` links to draft starters at `/aero/`. Opening a starter does not submit a prompt. Model configuration and context selection stay under user control.

`lyfe/network.js` implements Connect profiles, posts, saved items, films and follows. Each local ID uses a non-exportable signing key in IndexedDB. Clearing site data removes the local identity. Shared links contain readable content in the fragment. A signature checks authorship by a key and cannot establish a person's identity. Treat any shared link as public. `lyfe/people.html` keeps private contacts separate.

Public database publishing defaults to off. Before changing `publicFeedEnabled`, review the migration in `supabase/migrations/`, verify policies in a test project with separate accounts and establish moderation and deletion procedures. Keep service-role keys out of the client.

## Research

`research/eos-wm/` and `research/eos-f1/` describe separate programs. The versioned EOS-WM payload preserves its original source paths, attribution and published file hashes for reproducibility.

`papers.html` has two public engineering reports and a protected collection. `js/papers.js` uses Web Crypto locally. Legacy SSE1 and JSON envelopes use different metadata and key derivation settings. Retain their original identifiers. Never log keys, add protected plaintext to the site or rely on robots.txt for authorization.

Run `python scripts/checks.py` to check indexed pages, archive coverage, release hashes and local links.

## Backend scaffold


`backend/` is a separate FastAPI and SQLite service with tested health, authentication, contact, and security boundaries. It is not currently required by the website.

```text
backend/app/
  main.py        Application setup and router registration
  config.py      Environment-driven settings
  db.py          Database engine and sessions
  models.py      User, token, contact, and newsletter models
  schemas.py     Request and response contracts
  security.py    Password hashing and token handling
  routers/       Feature-specific endpoints
backend/tests/   Automated behavior and security tests
```

Deploy the backend only when a feature needs server-owned data. Before production deployment, add the production database, rate limits, email verification, observability, backups, and a reviewed secret-management path.
