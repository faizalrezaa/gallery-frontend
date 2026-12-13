# Gallery frontend

The Next.js App Router and TypeScript interface for Film Gallery. Visitors browse published rolls and collections in a masonry gallery with a keyboard- and touch-enabled lightbox. The administrator can upload scans, manage inherited film metadata, curate collections, and control roll and photo visibility.

[Gallery backend](https://github.com/faizalrezaa/gallery-backend) · [AWS architecture and deployment](https://github.com/faizalrezaa/gallery-infrastructure)

![Local application preview showing the public masonry gallery](docs/screenshots/gallery.png)

## Run locally

Use Node.js 24, which matches the CI runner and container, and npm. Start the Go API and create a local administrator with the [backend setup](https://github.com/faizalrezaa/gallery-backend#local-development).

```sh
npm ci
API_URL=http://127.0.0.1:8080 npm run dev
```

Open [the gallery](http://localhost:5173) or [the admin login](http://localhost:5173/admin/login). The development server rewrites browser requests from `/api/*` to `API_URL`. Public server components fetch content directly from that origin.

## Runtime and container

| Setting | Purpose |
| --- | --- |
| `API_URL` | Server-side Go API origin, reachable from the Next.js process. Defaults to `http://127.0.0.1:8080`. |
| `SITE_URL` | Public HTTPS origin used to resolve absolute metadata URLs. |
| `PORT` | Container HTTP port, default `3000`. |

In a deployment, route `/api/*` to Go and all other paths to Next.js on the same public origin. The development rewrite is disabled in the production build. The browser keeps access tokens in memory and uses the backend's HttpOnly refresh cookie. Public and private media reads go through the Go API's visibility and authorization checks.

The admin uses multipart uploads by default. When the backend advertises direct upload mode, the queue uses a presigned PUT followed by authenticated completion. This path requires browser Web Crypto and the backend's [provider verification](https://github.com/faizalrezaa/gallery-backend#verification-before-enabling).

```sh
npm run check
npm test
npm run build
docker build -t gallery-frontend:local .
```

Use `npm start` for the native build. The container runs the standalone Next.js server as a non-root user on distroless Node.js 24. Its health check fetches `/robots.txt`. GitHub Actions runs type checks and tests, builds and scans the image, and publishes an immutable commit-SHA tag to ECR from `main`.

## Provenance and license

Separated from [Film Gallery](https://github.com/NeoRecasata/film-gallery) at commit `d7b59e84b874d1e7c9305056662ee3948212bbfb`. Git history retains upstream attribution. The source README declares MIT. See [LICENSE](LICENSE) for the outstanding license notice verification.
