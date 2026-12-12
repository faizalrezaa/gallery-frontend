# Gallery frontend

A self-hosted photo gallery built for film photographers. Organize your scans by roll, curate collections, and share your work through a minimal dark-themed gallery.

## Screenshots

**Public gallery** — Masonry grid with dark background, letting the photos speak for themselves.

![Public gallery with masonry grid layout](docs/screenshots/gallery.png)

**Admin dashboard** — Overview of rolls, photos, collections, and storage usage.

![Admin dashboard](docs/screenshots/admin-dashboard.png)

**Roll management** — Organize uploads by roll with shared metadata (camera, film stock, location).

![Rolls view with cover photos and metadata](docs/screenshots/admin-rolls.png)

**Roll detail** — Edit roll metadata and manage individual photos. Per-photo visibility and metadata overrides.

![Roll detail with metadata form and photo grid](docs/screenshots/admin-roll-detail.png)

## Features

- **Roll-based organization** — Upload photos by roll, just like you shoot. Each roll carries shared metadata (camera, film stock, lens, location, date) that individual photos inherit.
- **Masonry grid gallery** with fullscreen lightbox, keyboard/swipe navigation, and film metadata overlay
- **Collections** — Curate photos from any roll into themed sets
- **Per-photo overrides** — Override roll metadata on individual frames when needed
- **Visibility control** — Publish/draft rolls and hide individual photos within a roll
- **Automatic image processing** — Three WebP variants (400px, 1200px, 2400px) with BlurHash placeholders
- **Pluggable storage** — Local filesystem or any S3-compatible service (AWS, Cloudflare R2, MinIO)
- **Single-user** — One photographer per instance

## Local development

Requires Node.js 22.18 or later and npm. Start the backend with local PostgreSQL
and private local storage using the gallery-backend README. From this repo:

```bash
npm ci
API_URL=http://127.0.0.1:8080 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://localhost:5173/admin/login` and sign in with the account created
by the backend bootstrap CLI. Browser requests use relative `/api/*` URLs.
Vite forwards them to `API_URL`. Server-side page loads also use `API_URL`.
If unset, both use `http://localhost:8080`.

## Build and test

```bash
npm run check
node tests/auth.test.mjs
node tests/media.test.mjs
npm run build
```

Run the built SvelteKit adapter with `node build`. Set the process
`API_URL` to the backend address for server-side requests, plus `HOST` and
`PORT` for the frontend listener. In a deployment, route `/api/*` to the backend
on the same origin as the frontend. The Vite proxy only runs during development.
Serve the browser-facing origin over HTTPS in production.

## Provenance and license

This repository was separated from [Film Gallery](https://github.com/NeoRecasata/film-gallery) at commit
`d7b59e84b874d1e7c9305056662ee3948212bbfb`. The retained Git history preserves upstream author attribution.
The source README declares MIT. See [LICENSE](LICENSE) for the declaration and
the outstanding license notice verification.
