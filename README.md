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

## Production container

Build independently from this repository with Docker and BuildKit.

```sh
docker build -t gallery-frontend:local .
trivy image --scanners vuln,secret gallery-frontend:local
```

The builder uses the npm lockfile and enables Next.js standalone output
only for the container build. The final distroless Node 24 image includes
the traced server, static assets and public files. It runs as UID/GID 65532
with no shell. It supports a read-only root filesystem and a temporary
writable `/tmp`. Native `npm run build` and `npm start` remain available.

Set `API_URL` to a backend origin reachable from the container, for example
`http://backend:8080`, and `SITE_URL` to the browser-facing HTTPS origin.
Both values are server-side runtime variables. Keep the default
`HOSTNAME=0.0.0.0` for loopback health checks. `PORT` defaults to 3000.
No backend secrets or environment files are needed during the build.

Route same-origin `/api/*` to Go and other paths to this container.
The health check reads `/robots.txt` with Node. Monitor backend readiness
separately. Send SIGTERM directly to the container and allow at least
60 seconds for Next.js to drain. The tested Next.js version exits with
status 143 after handling SIGTERM.

For integration with PostgreSQL, local media and HTTPS, use the sibling
`gallery-backend/docker/README.md` instructions from the backend checkout.
That guide also records the image scan results and outstanding checks.
Caddy is used only by the local integration stack.

## Local development

Requires Node.js 22.18 or later and npm. Start the backend with local PostgreSQL
and private local storage using the gallery-backend README. From this repo:

```bash
npm ci
API_URL=http://127.0.0.1:8080 npm run dev
```

Open `http://localhost:5173/admin/login` and sign in with the account created
by the backend bootstrap CLI. Browser requests use relative `/api/*` URLs.
Next.js rewrites these requests to `API_URL` in development. Public server components
load content directly from the same endpoint. The default is `http://127.0.0.1:8080`.
Restart the development server after changing the API address.

## Upload transport

The admin roll response selects the transport. Local storage and older backends
use the existing multipart endpoint. There is no frontend storage configuration
or browser SDK. Direct uploads are disabled by default in the backend.

For a verified S3-compatible provider, follow the backend README before
enabling direct uploads. The browser requires HTTPS or a secure local context
for Web Crypto. Allow the storage endpoint in any applicable Content Security
Policy `connect-src` directive. Bucket CORS must permit the gallery origin,
PUT and Content-Type. The endpoint must be reachable without redirects.

The queue sends one file at a time. It requests a ticket through the admin API,
hashes the selected file with SHA-256, sends the raw File to storage without
cookies or Authorization, then posts the digest to the authenticated completion
endpoint. Web Crypto reads one file into browser memory. Keep the configured
file limit appropriate for the target devices. Never log the signed URL.

The existing Retry button reuses the completion ID after an uncertain result
while the file remains in the queue. A failed transfer or expired reservation
can request a new ticket. A successful PUT alone never updates the gallery.
Previews and public reads continue to use the Go API. To return to multipart,
disable direct uploads on the backend and reload the roll page.

Local browser checks used loopback fixtures. Live provider CORS, privacy and
signed size enforcement still need verification on each target deployment.

## Build and test

```bash
npm run check
npm test
npm run build
```

Run the Next.js App Router server with `npm start -- --hostname 127.0.0.1 --port 3000`.
Set `API_URL` at runtime to a private backend address and `SITE_URL` to the
public HTTPS origin used for Open Graph images. These variables remain on the
server. Use the same origin for both applications in production.

- Route `/api/*` directly to the Go backend, including uploads and media. Forward
  authorization headers, cookies, and cache directives. Allow the configured
  upload size and processing time. The development rewrite is disabled in production.
- Route all other paths to Next.js. Keep publication-sensitive pages dynamic.
  Public images use the backend's responsive variants and visibility checks.
- Admin requests use browser memory for access tokens. The Go API issues and
  rotates the HttpOnly refresh cookie. Private previews use temporary object URLs.

## Provenance and license

This repository was separated from [Film Gallery](https://github.com/NeoRecasata/film-gallery) at commit
`d7b59e84b874d1e7c9305056662ee3948212bbfb`. The retained Git history preserves upstream author attribution.
The source README declares MIT. See [LICENSE](LICENSE) for the declaration and
the outstanding license notice verification.
