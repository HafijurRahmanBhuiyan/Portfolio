# Hafijur Rahman Bhuiyan — Personal Portfolio

A responsive, database-backed personal portfolio built with **Next.js**, **Express**, and **PostgreSQL**. The public site is server-rendered from repository-controlled HTML, while projects, logos, and visibility state are managed from an authenticated Developer Mode dashboard at `/developer`.

Docker Compose starts the complete stack with one command: Next.js web app, Express API, and PostgreSQL.

**Live site:** https://hafijurrahmanbhuiyan.github.io/Portfolio/

> The GitHub Pages link is the public static preview. Developer Mode, logo uploads, hide/show, delete, and database-backed project editing require the full Next.js + API + PostgreSQL stack described below.

---

## Live Link: https://hafijurportfolio.vercel.app
## Table of Contents

- [Overview](#overview)
- [Highlights](#highlights)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Features](#features)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Developer Mode](#developer-mode)
- [API Reference](#api-reference)
- [Database](#database)
- [Security](#security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Customization](#customization)
- [Accessibility](#accessibility)
- [Performance](#performance)
- [Browser Support](#browser-support)
- [Troubleshooting](#troubleshooting)
- [Known Limitations](#known-limitations)
- [Author](#author)
- [License](#license)

---

## Overview

The project has two surfaces:

1. **Public portfolio** — the marketing/résumé site with an animated hero, skills and project filters, project detail modals, theme switching, ambient audio, and responsive navigation.
2. **Developer Mode** — an authenticated dashboard for creating, editing, hiding, deleting, and reordering projects stored in PostgreSQL.

The public page is rendered by `app/page.js` from the trusted `index.html` body. The admin page is rendered by `app/developer/page.js` from `developer.html`. Both HTML files pass through `lib/trusted-html.js`, which strips scripts and inline event handlers before the markup is sent to React. Project data is not interpolated into that HTML; it is fetched from the API and inserted into the DOM with safe DOM APIs.

Projects are stored with their full display metadata in the `projects.data` JSONB column. The public API excludes hidden projects server-side, so a hidden project never reaches the browser.

---

## Highlights

| Area                 | What it does                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Projects**         | PostgreSQL-backed project cards, editable from Developer Mode without rebuilding the frontend                                  |
| **Hide / Show**      | Removes a project from the public portfolio while keeping it visible in Developer Mode; reversible at any time                 |
| **Permanent delete** | Deletes a project from PostgreSQL after an explicit confirmation dialog; not a soft delete                                     |
| **Ordering**         | Drag-and-drop and keyboard-accessible Move up / Move down controls, saved through an ETag-checked transaction                  |
| **Images**           | Authenticated logo uploads with magic-byte validation, random filenames, and a 2 MB limit                                      |
| **Security**         | Argon2id admin authentication, opaque HTTP-only sessions, CSRF protection, trusted-origin checks, rate limiting, audit records |
| **Deployment**       | Managed Vercel + Render + Neon topology or self-hosted Docker Compose                                                          |
| **Quality gates**    | Unit/static tests, disposable integration/browser/smoke stacks, Compose validation, build checks, secret scanning, CI          |

---

## Tech Stack

| Layer         | Choice                                  | Notes                                                                        |
| ------------- | --------------------------------------- | ---------------------------------------------------------------------------- |
| Frontend      | Next.js 15 App Router, React 19         | Server-rendered portfolio shell with client-side behavior loaded from `/js/` |
| Public markup | `index.html`                            | Trusted source body rendered by `app/page.js`                                |
| Admin markup  | `developer.html`                        | Trusted source body rendered by `app/developer/page.js`                      |
| Styling       | CSS3 custom properties, Grid, Flexbox   | Dark/light themes, fluid `clamp()` type, reduced-motion support              |
| Behavior      | Vanilla JavaScript                      | Audio engine, canvas particles, filters, modal, admin dashboard              |
| API           | Node.js 22 + Express 5                  | Authentication, project CRUD, uploads, health/readiness                      |
| Database      | PostgreSQL 17                           | Projects, sessions, login attempts, collection version, audit log            |
| Uploads       | Persistent volume / Render disk         | Logos served from `/api/uploads/...`                                         |
| Containers    | Docker Compose                          | Development, test, and production profiles                                   |
| Tests         | Node test runner + Playwright           | Unit, static, integration, browser, smoke, and Compose checks                |
| Deployment    | Vercel, Render, Neon, or Docker Compose | Browser always calls same-origin relative `/api/...` paths                   |

---

## Architecture

```text
Browser
  │
  ├── /                 ──► Next.js web app ──► index.html body + /js/projects.js
  ├── /developer        ──► Next.js web app ──► developer.html body + /js/admin.js
  └── /api/:path*       ──► Next.js rewrite ──► Express API ──► PostgreSQL
                                                   │
                                                   └──► UPLOAD_DIR (logos)
```

- In Docker, Next.js rewrites `/api/*` to the internal `api` service on port `4000`.
- On Vercel, Next.js rewrites `/api/*` to the Render API using the server-only `API_INTERNAL_URL`.
- The browser never receives the API origin and always uses relative `/api/...` paths.
- Uploaded logos are served by the Express API, not copied into the Next.js build.

---

## Project Structure

```text
.
├── app/
│   ├── page.js                  # Public portfolio route
│   ├── developer/page.js        # Developer Mode route
│   ├── layout.js                # Metadata, fonts, global styles
│   ├── portfolio-behavior.js    # Loads /js/projects.js and /js/script.js
│   ├── developer/behavior.js    # Loads /js/admin.js
│   └── site.css                 # Admin/page-level styles
├── index.html                   # Trusted public portfolio markup
├── developer.html               # Trusted Developer Mode markup and inline CSS
├── css/
│   └── style.css                # Public design system and component styles
├── js/
│   ├── script.js                # Public behavior modules
│   ├── projects.js              # Public project API rendering
│   └── admin.js                 # Developer Mode dashboard
├── public/
│   ├── css/style.css            # Runtime copy served by Next.js
│   ├── js/                      # Runtime copies served by Next.js
│   └── assets/                  # Runtime profile/resume assets
├── server.js                    # Express API
├── lib/
│   ├── config.js                # Environment policy and production validation
│   ├── deployment.js            # Rewrite/database URL helpers
│   ├── migrations.js            # Advisory-locked migration runner
│   ├── projects.js              # Project validation and normalization
│   ├── runtime.js               # API port and upload directory resolution
│   └── trusted-html.js          # Trusted HTML extraction boundary
├── migrations/                  # Additive SQL migrations
├── scripts/                     # Password hash, test stacks, smoke, build scrubbers
├── tests/                       # Unit, static, integration, and browser tests
├── projects.json                # Initial seed, used only when projects is empty
├── metadata.json                # Lightweight project descriptor
├── Dockerfile                   # Multi-stage Node 22 image
├── docker-compose.yml           # Production profile
├── docker-compose.dev.yml       # Local development profile
├── docker-compose.test.yml      # Disposable integration/test profile
├── next.config.mjs              # API rewrite and common headers
└── middleware.js                # Page CSP nonce and HSTS
```

### Source and runtime copies

Next.js serves static files from `public/`. The public JavaScript and main stylesheet therefore exist in two places:

- `js/script.js` ↔ `public/js/script.js`
- `js/projects.js` ↔ `public/js/projects.js`
- `js/admin.js` ↔ `public/js/admin.js`
- `css/style.css` ↔ `public/css/style.css`

Keep each pair identical. `npm run check:duplicates` verifies that security-sensitive source/public copies do not drift.

---

## Features

### Public portfolio

- **Server-rendered shell** — `index.html` is delivered with the initial page response.
- **Dual theme** — obsidian dark theme and a full light theme, persisted in `localStorage` and applied before first paint.
- **Ambient audio** — generative Web Audio soundscape with pads, delay, and bell chimes; no audio files ship with the site.
- **Animated background** — canvas particle field, CSS cyber grid, gradient orbs, and cursor spotlight.
- **Interactive hero** — role typewriter, live Dhaka clock, terminal-style summary panes.
- **Skills filters** — All Disciplines, Languages, Frontend, Backend & APIs, Databases, Tools & DevOps, AI / ML.
- **Project filters** — All Projects, AI & Automation, Full-Stack Systems, Trading & Web.
- **Dynamic project grid** — cards are hydrated from `GET /api/public-projects`; hidden projects are excluded and an empty state appears when nothing is published.
- **Project modal** — 3D flip between overview and technical detail, touch rotation, scroll lock, Escape dismissal.
- **Scroll experience** — progress beam, scroll-depth pill, active-section navigation, reveal-on-scroll animations.
- **Mobile navigation** — slide-in drawer with outside-click and Escape dismissal.
- **Feedback** — accessible `aria-live` toast region for interactions.
- **SEO/social metadata** — metadata in `app/layout.js`, structured page markup, complete favicon set.

### Developer Mode

- **Authentication** — email + password login with Argon2id verification and an HTTP-only session cookie.
- **Create / edit** — six editable fields: Title, Logo, Description, Tech usage, Live link, and GitHub link.
- **Metadata preservation** — editing keeps hidden card metadata and the existing project ID instead of creating a duplicate.
- **Logo upload** — PNG, JPEG, WebP, or GIF up to 2 MB; validated by declared type and magic bytes.
- **Hide / Show** — hides a project from the public portfolio while keeping it in Developer Mode. Hidden rows are faded, marked with a **Hidden** badge, and can be shown again later.
- **Permanent delete** — requires a confirmation dialog and deletes the database row. There is no undo.
- **Drag reorder** — move a project by its drag handle, or use the keyboard-accessible Move up / Move down buttons.
- **Save order** — persists the complete order through `PUT /api/projects`.
- **Conflict handling** — stale writes return `409`; the dashboard reloads the latest server state instead of overwriting it.
- **Status feedback** — every action announces success, failure, or a conflict through the dashboard message area.

### Platform

- **Health checks** — `/api/health` and `/api/ready`; readiness verifies PostgreSQL and upload-directory writability.
- **Migrations** — versioned, additive, transactional, and advisory-locked.
- **Seeding** — `projects.json` is imported only when the `projects` table is empty.
- **Audit log** — admin actions store request IDs, HMAC session references, actor, action, resource, and non-secret summaries.
- **Structured logging** — JSON events with request IDs; secrets are never logged.

---

## Quick Start

### Prerequisites

- Docker Compose v2
- Node.js 22 (for the password-hash helper; the runtime is containerized)
- Git

### 1. Create the local environment file

```bash
cp .env.example .env
```

`.env` is ignored by Git. Never commit it.

### 2. Generate the admin password hash

The helper reads the password from stdin and prints only the Argon2id hash:

```bash
read -s ADMIN_PASSWORD_INPUT
printf '%s' "$ADMIN_PASSWORD_INPUT" | node scripts/hash-admin-password.mjs
unset ADMIN_PASSWORD_INPUT
```

Paste the single-line output into `.env` inside single quotes, because Argon2id hashes contain `$`:

```dotenv
ADMIN_PASSWORD_HASH='$argon2id$...'
```

Set `ADMIN_EMAIL` to the login email. The password you typed is the login password. Never put the plaintext password in the repository.

### 3. Configure the web origin

The default development web port is `3000`:

```dotenv
PORT=3000
TRUSTED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

`TRUSTED_ORIGINS` must match the exact browser origin, including the port. If port 3000 is already in use, see [Troubleshooting](#troubleshooting).

### 4. Validate the Compose configuration

```bash
docker compose -f docker-compose.dev.yml config -q
```

This validates interpolation without printing resolved secrets.

### 5. Start the development stack

```bash
docker compose -f docker-compose.dev.yml up --build
```

Open the public site at `http://localhost:3000/` and Developer Mode at `http://localhost:3000/developer`.

The development profile uses:

- `NODE_ENV=development`, `APP_ENV=development`
- `HTTPS_TERMINATED=false`
- `TRUST_PROXY_HOPS=0`
- HTTP localhost origins
- Separate `portfolio-db-dev` and `portfolio-uploads-dev` volumes
- No host-published PostgreSQL port

It still requires a valid `ADMIN_PASSWORD_HASH`; authentication is never disabled.

### 6. Stop the stack

```bash
docker compose -f docker-compose.dev.yml down
```

PostgreSQL data and uploaded logos remain in the dev volumes. `docker compose -f docker-compose.dev.yml down -v` also deletes those volumes; use it only when you intentionally want a clean development database and upload store.

### Optional: run without Docker

Node 22 and a reachable PostgreSQL instance are required.

```bash
npm ci
# Export PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD, ADMIN_EMAIL,
# ADMIN_PASSWORD_HASH, SESSION_SECRET, TRUSTED_ORIGINS, and UPLOAD_DIR.
npm run api
```

In a second terminal:

```bash
npm run dev
```

The Next.js development server uses `http://localhost:3000` by default, and the API uses port `4000` unless `PORT` or `API_PORT` changes it.

---

## Environment Variables

| Variable                                      | Purpose                                                                  | Development default / notes                               |
| --------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| `NODE_ENV` / `APP_ENV`                        | Selects development, test, or production policy                          | `development` for the dev Compose file                    |
| `PORT`                                        | Published web port; also the first API-port choice on Render             | `3000` for local web; Render injects it                   |
| `API_PORT`                                    | API listener port when `PORT` is not set                                 | `4000` in Compose                                         |
| `TRUSTED_ORIGINS`                             | Comma-separated exact browser origins allowed to call auth/mutation APIs | Must match the web origin, including port                 |
| `TRUST_PROXY_HOPS`                            | Exact number of trusted reverse proxies                                  | `0` locally; `1` for a single managed proxy               |
| `HTTPS_TERMINATED`                            | Enables secure cookies and HSTS when production mode is active           | `false` locally; `true` in production                     |
| `ADMIN_EMAIL`                                 | Admin login email                                                        | Set a real mailbox for your deployment                    |
| `ADMIN_PASSWORD_HASH`                         | Argon2id hash of the admin password                                      | Required; generate with `scripts/hash-admin-password.mjs` |
| `SESSION_SECRET`                              | HMAC key for session and CSRF references                                 | Use a random base64url value in production                |
| `POSTGRES_PASSWORD`                           | PostgreSQL password for Compose                                          | Required by production Compose                            |
| `PGHOST` / `PGPORT` / `PGDATABASE` / `PGUSER` | Compose PostgreSQL connection parameters                                 | Set by Compose                                            |
| `DATABASE_URL`                                | Managed PostgreSQL URL (Render/Neon)                                     | Optional in Compose; required for the Render topology     |
| `UPLOAD_DIR`                                  | Absolute persistent directory for uploaded logos                         | `/app/uploads` in Compose; `/var/data/uploads` on Render  |
| `API_INTERNAL_URL`                            | Server-only API origin used by the Next.js rewrite                       | `http://api:4000` in Compose; Render origin on Vercel     |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`          | Shared key when Server Actions are introduced or web is scaled           | Optional for a single instance                            |
| `RENDER`                                      | Set automatically by Render; enables managed-deployment requirements     | Do not set manually locally                               |
| `VERCEL`                                      | Set automatically by Vercel; enables production rewrite validation       | Do not set manually locally                               |

Production requires `NODE_ENV=production` and `APP_ENV=production` to agree, `HTTPS_TERMINATED=true`, HTTPS trusted origins, a valid admin email, a strong Argon2id hash, a strong session secret, a strong database credential, an absolute `UPLOAD_DIR`, and a bounded `TRUST_PROXY_HOPS`.

For managed Neon URLs, use the **direct** endpoint with `sslmode=require`. Pooled `-pooler` hosts are rejected because startup migrations use a session-level advisory lock.

---

## Developer Mode

Open `/developer` after the web and API services are healthy.

### Signing in

1. Enter the `ADMIN_EMAIL` value from `.env`.
2. Enter the password whose Argon2id hash is stored in `ADMIN_PASSWORD_HASH`.
3. Successful login creates an opaque `dev_session` cookie and returns a CSRF token for subsequent mutations.

Sessions are `HttpOnly`, `SameSite=Strict`, scoped to `/`, and `Secure` in production. Idle sessions expire after 30 minutes; absolute sessions expire after 8 hours.

### Managing projects

The editor intentionally exposes six fields:

- **Title**
- **Logo**
- **Description**
- **Tech usage**
- **Live link**
- **GitHub link**

Other stored metadata (subtitle, categories, tags, display URL, status, image alt text, and the `hidden` flag) is preserved when a project is edited.

Each project row provides:

| Action        | Behavior                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------- |
| **Edit**      | Loads the project into the form; saving updates the existing project instead of adding a duplicate |
| **Hide**      | Hides the project from `/api/public-projects`; it stays in Developer Mode and can be shown again   |
| **Show**      | Restores a hidden project to the public portfolio                                                  |
| **Move up**   | Moves the project one position earlier and marks the order dirty                                   |
| **Move down** | Moves the project one position later and marks the order dirty                                     |
| **Drag**      | Reorders by dragging the handle; keyboard users can use Move up / Move down                        |
| **Delete**    | Asks for confirmation, then permanently deletes the database row                                   |

Hidden projects are styled with a faded row, dashed border, and a **Hidden** badge. Hiding is reversible. Deleting is permanent and is handled by a separate API operation.

### Saving order

Use **Save order** to persist the complete list. The dashboard sends the array to `PUT /api/projects` with the current CSRF token and `If-Match` ETag. The API validates every project, writes `sort_order` from the array index, bumps `project_collection.version`, and commits the change in one transaction.

If another session changed the collection first, the API returns `409`. The dashboard then loads the latest server state for review instead of silently overwriting it.

### Logo uploads

Logos are uploaded over `POST /api/uploads` with the session cookie and CSRF token. The API:

- accepts only PNG, JPEG, WebP, and GIF;
- checks the declared content type against magic bytes;
- rejects empty files and files over 2 MB;
- stores a random 128-bit filename in `UPLOAD_DIR`;
- serves the result from `/api/uploads/<32-hex>.<ext>` with an immutable cache policy.

SVG, HTML, remote image URLs, and path traversal attempts are rejected.

---

## API Reference

All mutating routes require a trusted `Origin`, a live admin session, and `X-CSRF-Token`. Project mutations also require `If-Match` with the current collection ETag.

| Method   | Path                   | Auth           | Description                                                                  |
| -------- | ---------------------- | -------------- | ---------------------------------------------------------------------------- |
| `GET`    | `/api/health`          | Public         | Liveness check; returns `{ "ok": true }`                                     |
| `GET`    | `/api/ready`           | Public         | Readiness; checks PostgreSQL and upload-directory writability                |
| `POST`   | `/api/login`           | Public         | Email/password login; sets the session cookie and returns a CSRF token       |
| `POST`   | `/api/logout`          | Session + CSRF | Revokes the current session and clears the cookie                            |
| `POST`   | `/api/uploads`         | Session + CSRF | Raw image upload; returns `{ ok, path, url }`                                |
| `GET`    | `/api/uploads/:file`   | Public         | Serves an uploaded logo with immutable caching                               |
| `GET`    | `/api/public-projects` | Public         | Returns visible projects ordered by `sort_order,id`; excludes hidden records |
| `GET`    | `/api/projects`        | Admin session  | Returns all projects plus `ETag` and `X-CSRF-Token`                          |
| `PUT`    | `/api/projects`        | Session + CSRF | Replaces the complete collection and saved order; requires `If-Match`        |
| `PATCH`  | `/api/projects/:id`    | Session + CSRF | Sets `{ "hidden": true }` or `{ "hidden": false }`; requires `If-Match`      |
| `DELETE` | `/api/projects/:id`    | Session + CSRF | Permanently deletes one project; requires `If-Match`                         |

### Project record

```json
{
  "id": "project-id",
  "title": "Project title",
  "subtitle": "Project",
  "categories": "",
  "tags": ["React", "PostgreSQL"],
  "live": "https://example.com/",
  "github": "https://github.com/example/project",
  "image": "api/uploads/0123456789abcdef0123456789abcdef.png",
  "imageAlt": "Project title",
  "url": "example.com",
  "status": "Live",
  "description": "A project description.",
  "hidden": false
}
```

Validation rules include:

- IDs use `A-Za-z0-9_-`, up to 80 characters.
- The collection is capped at 100 projects.
- Titles are up to 180 characters; descriptions up to 5,000.
- Tags are limited to 30 items of 50 characters each.
- `live` and `github` must be HTTP(S) URLs.
- Images must be repository assets or hashed upload paths.
- `hidden` must be a boolean when present; it defaults to `false`.

### Common status codes

| Status | Meaning                                                     |
| ------ | ----------------------------------------------------------- |
| `200`  | Success                                                     |
| `201`  | Upload created                                              |
| `400`  | Invalid request body, project data, or project ID           |
| `401`  | Missing, expired, or revoked session                        |
| `403`  | Untrusted origin or CSRF verification failure               |
| `404`  | Project or uploaded file not found                          |
| `409`  | Stale `If-Match`; reload the latest collection              |
| `413`  | Request or upload is too large                              |
| `415`  | Unsupported or mismatched image type                        |
| `428`  | Missing `If-Match`; refresh before saving                   |
| `429`  | Too many login attempts                                     |
| `503`  | Database, configuration, or service temporarily unavailable |

---

## Database

PostgreSQL stores:

| Table                | Purpose                                                                   |
| -------------------- | ------------------------------------------------------------------------- |
| `projects`           | Project rows with `id`, `sort_order`, and validated JSONB `data`          |
| `project_collection` | Single-row collection version used for ETag concurrency                   |
| `admin_sessions`     | HMAC session references, CSRF hashes, timestamps, and revocation state    |
| `login_attempts`     | Per-IP and per-account failure counters and temporary blocks              |
| `admin_audit`        | Security-relevant admin actions with request IDs and non-secret summaries |
| `schema_migrations`  | Applied migration versions                                                |

Migrations live in `migrations/` and are applied automatically at API startup. They are transactional, additive, and guarded by a session-level PostgreSQL advisory lock. There is no destructive down migration; roll back application code and leave the additive schema in place.

`projects.json` is used only when the `projects` table is empty. After the first startup, edit projects through Developer Mode rather than editing the seed file.

---

## Security

The full policy, header ownership, migration/rollback guidance, and remaining risks are documented in [`docs/security.md`](docs/security.md).

Key controls:

- **Fail-closed production policy** — production mode cannot be downgraded by `APP_ENV`; missing or unsafe settings stop the API before it listens.
- **Authentication** — Argon2id password hashes; timing-safe email and CSRF comparisons; generic login errors.
- **Sessions** — opaque 32-byte tokens; only HMAC references are stored; `HttpOnly`, `SameSite=Strict`, `Secure` in production; 30-minute idle and 8-hour absolute limits.
- **CSRF and origins** — every mutation requires a trusted exact `Origin` and `X-CSRF-Token`; wildcard and localhost production origins are rejected.
- **Concurrency** — project writes require `If-Match`; stale writes return `409` and do not mutate data.
- **Rate limiting** — repeated login failures are tracked per IP and account and blocked for up to 15 minutes.
- **Audit log** — project saves, hide/show, delete, and uploads create audit records with no raw tokens or secrets.
- **Page CSP** — nonce-based `script-src` with `strict-dynamic`; no inline scripts. The API uses a restrictive `default-src 'none'` policy.
- **Trusted HTML boundary** — repository HTML is stripped of scripts and inline handlers before rendering; database/admin content enters the DOM through `textContent` and validated URLs.
- **Upload safety** — image type is checked against magic bytes; files are stored under random names; directory traversal and unknown files return `404`.
- **Migrations** — advisory-locked and transactional; failed migrations leave no partial schema record.
- **Logging** — JSON events include request IDs and non-secret metadata only.

CI additionally runs Gitleaks for secret scanning.

---

## Testing

Install dependencies and browser binaries first:

```bash
npm ci
npx playwright install chromium
```

### Commands

| Command                    | What it runs                                                               |
| -------------------------- | -------------------------------------------------------------------------- |
| `npm run format:check`     | Prettier check                                                             |
| `npm run lint`             | ESLint with zero warnings                                                  |
| `npm run typecheck`        | `node --check` across server, library, script, and test entrypoints        |
| `npm run check:duplicates` | Verifies source/public JavaScript and CSS copies are identical             |
| `npm test`                 | Unit and static regression tests                                           |
| `npm run build`            | Optimized Next.js production build and build-artifact scrubbing            |
| `npm run scan:artifacts`   | Checks generated artifacts for unexpected material                         |
| `npm run check:compose`    | Validates development, test, and production Compose configuration          |
| `npm run test:integration` | Disposable production-mode integration stack over HTTP                     |
| `npm run test:browser`     | Disposable development stack plus Playwright browser security suite        |
| `npm run test:smoke`       | Disposable production-mode smoke checks                                    |
| `npm run test:dev`         | Real development Compose profile with a disposable tmpfs database          |
| `npm run audit`            | High-severity npm audit                                                    |
| `npm run verify`           | Format, lint, typecheck, duplicate check, unit tests, build, artifact scan |

The integration, browser, smoke, and dev test commands create disposable Docker Compose projects with generated test credentials and random ports. They do not touch production or development volumes.

Coverage includes:

- routes, headers, CSP, authentication, session expiry, CSRF/Origin rejection, rate limiting, and audit records;
- ETag conflicts and stale-write protection;
- project ordering persistence and rollback;
- hide/show visibility filtering and permanent delete behaviour;
- logo upload authentication, type/magic-byte/size checks, serving, and caching;
- the six-field editor, edit-without-duplication, validation messages, drag/keyboard ordering, public order, mobile layout;
- secret-free logs, readiness failures, graceful shutdown, and absence of secrets in the DOM, storage, and loaded scripts.

GitHub Actions runs the same checks plus Gitleaks, Playwright, and disposable stack tests.

---

## Deployment

Two supported topologies:

1. **Managed:** Vercel for Next.js, Render for the Express API, Neon for PostgreSQL.
2. **Self-hosted:** Docker Compose with persistent PostgreSQL and upload volumes.

The browser always uses relative `/api/...` paths. The API origin stays server-side.

### Managed deployment: Vercel + Render + Neon

#### 1. Create the Neon database

1. Create a Neon project and database.
2. Turn connection pooling **off** when copying the connection string.
3. Use the **direct** Neon endpoint, not a pooled `-pooler` host.
4. Include `sslmode=require` in the connection string.
5. Store it only as the Render `DATABASE_URL` secret.

The API validates the URL shape without logging the URL or password.

#### 2. Create the Render API Web Service

| Setting           | Value                                                      |
| ----------------- | ---------------------------------------------------------- |
| Runtime           | Node                                                       |
| Build command     | `npm ci --omit=dev`                                        |
| Start command     | `npm run api`                                              |
| Health check path | `/api/ready`                                               |
| Persistent disk   | Mount at `/var/data/uploads` and set `UPLOAD_DIR` to match |

Render injects `PORT`. The API prefers `PORT`, then `API_PORT`, then `4000`, and binds to `0.0.0.0`.

Set these Render environment variables with real secrets:

```dotenv
NODE_ENV=production
APP_ENV=production
HTTPS_TERMINATED=true
TRUSTED_ORIGINS=https://your-vercel-production-origin.example
TRUST_PROXY_HOPS=1
DATABASE_URL=<direct Neon URL with sslmode=require>
ADMIN_EMAIL=<real admin email>
ADMIN_PASSWORD_HASH=<real Argon2id hash>
SESSION_SECRET=<real random base64url secret>
UPLOAD_DIR=/var/data/uploads
```

`TRUST_PROXY_HOPS` must match the exact proxy chain in front of the API. Start with `1` for a single Render Web Service and verify with request logs; do not guess.

#### 3. Configure Vercel

1. Import the repository as a Next.js project.
2. Set `API_INTERNAL_URL` to the Render API origin, for example `https://your-render-service.onrender.com`.
3. Set `HTTPS_TERMINATED=true`.
4. Do not create a browser-exposed API URL variable; the rewrite uses the server-only value.
5. Redeploy after changing environment variables, because the rewrite destination is resolved when the deployment starts.

Vercel preview deployments use different origins. The production configuration accepts only exact HTTPS origins, so admin login from a preview URL is rejected unless you configure a separate preview backend and trusted origin. Do not widen production to a wildcard.

#### 4. Upload persistence

Render's filesystem is ephemeral. Attach a Render persistent disk at the exact upload directory and point `UPLOAD_DIR` at it. Creating the directory alone is not persistence. `/api/ready` returns `503` when the upload directory is missing or not writable.

Do not delete the Render disk or Neon database while rotating credentials or redeploying. Back up Neon before schema changes.

#### 5. Post-deployment verification

```bash
curl -fsS https://your-render-service.onrender.com/api/health
curl -fsS https://your-render-service.onrender.com/api/ready
curl -fsS https://your-vercel-app.vercel.app/api/public-projects
curl -fsS https://your-vercel-app.vercel.app/
```

In a browser, open the Vercel URL and `/developer`, sign in, confirm the session cookie is `Secure`, `HttpOnly`, and `SameSite=Strict`, upload a logo, redeploy the Render service, and confirm the logo still loads.

### Self-hosted Docker Compose

Use the production file, never the development file:

```bash
docker compose config -q
docker compose up --build -d
```

The production profile publishes only the web port. The API and PostgreSQL stay on the internal network.

Required production values (supply real secrets through the host environment or a secret manager):

```dotenv
NODE_ENV=production
APP_ENV=production
HTTPS_TERMINATED=true
TRUSTED_ORIGINS=https://your-real-domain.example
ADMIN_EMAIL=valid-mailbox@your-real-domain.example
ADMIN_PASSWORD_HASH='<generated Argon2id hash>'
SESSION_SECRET='<random base64url value, at least 43 characters>'
POSTGRES_PASSWORD='<unique strong value, at least 24 bytes>'
TRUST_PROXY_HOPS=1
UPLOAD_DIR=/app/uploads
```

Missing values fail before containers start. Unsafe HTTPS settings, localhost production origins, weak hashes/secrets/passwords, and contradictory `NODE_ENV`/`APP_ENV` values also fail.

### Health and logs

```bash
docker compose ps
docker compose logs --tail=100 api web db
curl -fsS https://your-real-domain.example/api/health
curl -fsS https://your-real-domain.example/api/ready
```

`db`, `api`, and `web` should all report healthy. `/api/health` is liveness; `/api/ready` also checks PostgreSQL connectivity and upload-directory writability. A writability check catches a missing or read-only mount, but only a named volume or persistent disk proves the data survives redeploys.

### TLS, DNS, and proxy requirements

Terminate TLS at a trusted proxy, point DNS at it, and have it overwrite `X-Forwarded-*` headers, including `X-Forwarded-Proto: https`. Set `TRUST_PROXY_HOPS` to the exact number of trusted proxies in front of the web/API tier. HSTS is emitted only in production with `HTTPS_TERMINATED=true`. Do not publish the API or database ports.

### Secret rotation and backup

Treat every value ever present in a local `.env`, shell history, or old deployment as exposed. Generate new database, session, admin, and action-key values, update the database role and secret store together, restart the API, and verify a fresh admin login. Changing `SESSION_SECRET` invalidates existing sessions.

Take a verified PostgreSQL backup before upgrades. Restore only during a maintenance window after confirming the target volume.

### Shutdown

Development:

```bash
docker compose -f docker-compose.dev.yml down
```

Production:

```bash
docker compose down
```

Never run `docker compose down -v` in production; it deletes the PostgreSQL volume. `down -v` is appropriate only for disposable development or test environments when you intentionally want to erase data.

---

## Customization

### Content

All public copy lives in `index.html` inside the section markup. Anchors are:

`#home`, `#about`, `#skills`, `#experience`, `#projects`, `#education`, `#contact`.

The page is rendered by `app/page.js` through the trusted HTML boundary. Keep executable content out of `index.html`; client behavior belongs in `js/script.js` or `js/projects.js`.

### Theme and styling

Design tokens live at the top of `css/style.css` in `:root` and `:root[data-theme="light"]`. After editing the source stylesheet, copy it to `public/css/style.css` or run the duplicate check to confirm parity.

```css
:root {
  --bg: #030712;
  --surface: #0b132b;
  --text: #f8fafc;
  --accent: #3b82f6;
  --accent-cyan: #00f0ff;
  --accent-gradient: linear-gradient(
    135deg,
    #00f0ff 0%,
    #3b82f6 45%,
    #8b5cf6 100%
  );
  --mono: 'JetBrains Mono', ui-monospace, monospace;
  --head: 'Sora', sans-serif;
  --body: 'Inter', sans-serif;
}
```

### Projects

Use Developer Mode to add, edit, hide, show, delete, and reorder projects. The public portfolio refreshes from `/api/public-projects`; hidden projects are excluded server-side.

`projects.json` is only a first-run seed. Editing it after the database has projects will not change the live site unless the project table is intentionally reset.

### Images and résumé

Replace `assets/profile.jpg`, `assets/resume.pdf`, or the logo files in `assets/logos/` in place, and keep the corresponding `public/assets/` copies current. Project logos uploaded through Developer Mode are stored in the upload volume instead.

### Audio

The ambient engine is section 2 of `js/script.js`. Adjust master volume, pad levels, chime timing, and filter/delay settings there. No audio assets are required.

### Metadata

Page metadata and fonts are configured in `app/layout.js`. The lightweight project descriptor is `metadata.json`.

---

## Accessibility

- Skip-to-content link as the first focusable element.
- Semantic landmarks and a logical heading hierarchy.
- Accessible names and expanded state on navigation controls.
- Visible `:focus-visible` rings.
- `aria-live="polite"` toast announcements.
- Decorative canvas, grid, orbs, and cursor glow are `aria-hidden`.
- Full `prefers-reduced-motion` support; animations collapse and card transforms are disabled.
- Developer Mode controls include labels for Edit, Hide/Show, Move, Delete, and drag actions.
- Color tokens are chosen for contrast in both dark and light themes.

---

## Performance

- Server-rendered initial markup; dynamic project cards hydrate from a small JSON endpoint.
- Production Next.js build with compression and route-specific JavaScript.
- Fonts use `preconnect` and `display=swap`.
- Animations use compositor-friendly `transform` and `opacity`.
- Scroll effects use `IntersectionObserver` rather than scroll-event handlers.
- Canvas and audio work is capped to keep long sessions stable.
- Uploaded logos are served with immutable caching.

---

## Browser Support

| Browser                  | Support                                         |
| ------------------------ | ----------------------------------------------- |
| Chrome / Edge (Chromium) | Full                                            |
| Firefox                  | Full                                            |
| Safari / iOS Safari      | Full, including `backdrop-filter` and Web Audio |
| Legacy Edge (EdgeHTML)   | Not supported                                   |

The layout is responsive from 320px upward, with a dedicated mobile navigation drawer and stacked grids on small screens.

---

## Troubleshooting

### `http://localhost:3000/` shows the wrong app or a JSON `NOT_FOUND`

Another process is already listening on port 3000. Check:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
```

Choose a free port and update both values in `.env`:

```dotenv
PORT=3001
TRUSTED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001
```

Then restart the stack:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Open `http://localhost:3001/`. The trusted origin must match the port exactly.

### Compose stops because `ADMIN_PASSWORD_HASH` is missing

Generate a hash and place it in `.env` with single quotes:

```bash
read -s ADMIN_PASSWORD_INPUT
printf '%s' "$ADMIN_PASSWORD_INPUT" | node scripts/hash-admin-password.mjs
unset ADMIN_PASSWORD_INPUT
```

```dotenv
ADMIN_PASSWORD_HASH='$argon2id$...'
```

### Login succeeds but mutations return `403`

`TRUSTED_ORIGINS` does not match the browser origin. It must include the exact scheme, host, and port, for example `http://localhost:3001`. Restart the API after changing it.

### Project saves return `409` or `428`

- `409` means the collection changed in another session. Reload the dashboard and review the latest state.
- `428` means `If-Match` was missing. Refresh the project list before saving.

### Uploaded logos disappear after a deploy

The upload path is not persistent. In Compose, verify the `portfolio-uploads` / `portfolio-uploads-dev` volume is mounted at `UPLOAD_DIR`. On Render, attach a persistent disk and set `UPLOAD_DIR` to its mount path.

### Vercel shows API `404` responses

Set the server-only `API_INTERNAL_URL` to the Render API origin, redeploy Vercel, and confirm the rewrite is active. The browser should still call relative `/api/...` paths.

### Browser tests cannot find Chromium

```bash
npx playwright install chromium
```

### Production startup exits with `configuration_error`

Check the reason codes in the private platform log. Common causes are non-production `NODE_ENV`/`APP_ENV`, `HTTPS_TERMINATED` not set to `true`, a localhost `TRUSTED_ORIGINS`, an invalid admin email, a weak hash/secret/password, a missing absolute `UPLOAD_DIR`, a pooled Neon URL, or a missing `sslmode=require`.

---

## Known Limitations

- **Audio autoplay depends on browser policy.** The soundscape starts on the first trusted interaction when autoplay is blocked.
- **UI sound effects bypass the music master gain.** Clicks and modal sounds connect directly to the audio destination.
- **Theme preference only.** Audio state and filter selections reset on reload.
- **Delete is permanent.** Use Hide when you want to remove a project from the public site but keep it available in Developer Mode.
- **Single admin account.** There are no roles, invitations, or password-reset emails; the admin email and password hash are environment-managed.
- **No pagination.** The collection is capped at 100 projects.
- **Uploads are not resized server-side.** Logos must be 2 MB or smaller and use PNG, JPEG, WebP, or GIF.
- **Static-only hosting cannot run Developer Mode.** The dashboard requires the Express API and PostgreSQL.
- **No database read replica.** The API uses a single PostgreSQL connection pool.

---

## Author

**Hafijur Rahman Bhuiyan** — Software Engineer & Full-Stack Developer

React · TypeScript · Node.js · Django · PostgreSQL · AI/ML

- GitHub: [github.com/HafijurRahmanBhuiyan](https://github.com/HafijurRahmanBhuiyan)
- LinkedIn: [linkedin.com/in/hafijur-rahman-bhuiyan](https://www.linkedin.com/in/hafijur-rahman-bhuiyan)

---

## License

Released for personal portfolio use. All rights reserved.
