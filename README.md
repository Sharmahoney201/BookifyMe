<div align="center">

<img src="src/main/resources/static/images/logo.png" alt="BookifyMe logo" width="96" height="96">

# BookifyMe

**Find the book you won't put down.**

Search millions of titles, keep your shelves in one place, and get personalised recommendations that know your taste.

[![Live app](https://img.shields.io/badge/Live%20app-bookifyme--web.onrender.com-5B3DF5?logo=render&logoColor=white)](https://bookifyme-web.onrender.com/)
[![Java 17](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.0-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.com)
[![Deployed on Render](https://img.shields.io/badge/Deployed%20on-Render-46E3B7?logo=render&logoColor=white)](https://render.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-5B3DF5.svg)](LICENSE)

[**Open the live app**](https://bookifyme-web.onrender.com/) · [API](https://bookifyme-api.onrender.com) · [Recommender health](https://bookifyme-recommender.onrender.com/health) · [Deployment guide](DEPLOYMENT.md) · [Report a bug](https://github.com/Sharmahoney201/BookifyMe/issues) · [Request a feature](https://github.com/Sharmahoney201/BookifyMe/issues)

</div>

<p align="center">
  <img src="docs/screenshot.jpg" alt="BookifyMe home page" width="880">
</p>

<p align="center">
  <img src="docs/screenshot-recommendations.jpg" alt="Personalised Recommended for you row" width="880">
</p>

> [!NOTE]
> The live demo runs on free hosting (Render + Neon). If nobody has visited for a while, the first page load can take about a minute while the servers wake up. Recommendations fall back to popular/trending picks while the Python service wakes.

---

## Contents

- [Live deployment](#live-deployment)
- [About](#about)
- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Configuration reference](#configuration-reference)
- [Branching workflow](#branching-workflow)
- [Deploy for free](#deploy-for-free)
- [API reference](#api-reference)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Acknowledgements](#acknowledgements)
- [License](#license)

---

## Live deployment

BookifyMe is deployed as three independent services on [Render](https://render.com) backed by a [Neon](https://neon.com) PostgreSQL database:

| Service | Live URL | Hosted on |
|---|---|---|
| **React app** | **https://bookifyme-web.onrender.com/** | Render Static Site (CDN, never sleeps) |
| **Java API** | **https://bookifyme-api.onrender.com** | Render Web Service (Docker, free instance) |
| **Python recommender** | **https://bookifyme-recommender.onrender.com** · [`/health`](https://bookifyme-recommender.onrender.com/health) | Render Web Service (Docker, free instance, internal-key protected) |
| **PostgreSQL** | private (credentials stored only in Render env vars) | Neon Postgres (free plan, Singapore region) |

Only the **Java API is public**; the browser never talks to the Python recommender directly. Its `/internal/*` endpoints are protected by a shared `X-Internal-Key` header.

**Quick checks:**

```powershell
# Public feed from the Java API
curl.exe "https://bookifyme-api.onrender.com/api/recommendations/popular?limit=3"

# Recommender health (catalog_books > 0 once Java has synced)
curl.exe "https://bookifyme-recommender.onrender.com/health"

# Internal endpoint must reject callers without the key -> 401
curl.exe -i -X POST "https://bookifyme-recommender.onrender.com/internal/sync" -H "Content-Type: application/json" -d "{}"
```

**Free-plan behaviour:**

| Service | What to expect |
|---|---|
| **Java API** | Sleeps after ~15 minutes without traffic; next request wakes it in about a minute |
| **Python recommender** | Also sleeps; wakes with `catalog_books: 0` until Java re-syncs (automatic on the next shelf/genre change, or `POST /api/recommendations/sync`). Until then feeds gracefully fall back to popular / Google Books trending |
| **React static site** | Always on, served from Render's CDN |
| **Neon** | Pauses after 5 minutes of inactivity and wakes in a few seconds. 1 GB storage |
| **Google Books API** | Free daily quota (usually 1,000 requests/day); hydrated books are cached in Postgres |

Full deployment instructions, the environment-variable matrix, smoke checklist and troubleshooting live in [`DEPLOYMENT.md`](DEPLOYMENT.md).

---

## About

BookifyMe is a full-stack reading companion with a **React 19** frontend, a **Spring Boot 4** API, and a **Python FastAPI recommender** that combines content-based and collaborative filtering. It uses the Google Books API to search millions of titles, lets readers sort books onto personal shelves, tracks reading signals, and serves personalised recommendations in a responsive interface with light and dark themes.

---

## Features

| | |
|---|---|
| 🔍 **Search** | Find books by title, author or subject, with sort, print-type and language filters, plus live suggestions as you type |
| 🗂️ **Browse by genre** | One-tap categories, plus Trending and New releases rows on the home page |
| 📚 **Personal shelves** | *Currently reading*, *Want to read* and *Reading history* |
| 📈 **Reading stats** | Books read, pages read and genres explored |
| 🔐 **Accounts** | Register and sign in, secured with JWT |
| 🌗 **Light & dark themes** | Follows the device setting on first visit and remembers the reader's choice |
| ✨ **Recommendations** | Personalised *Recommended for you* row and **For you** page, genre onboarding / tuning, and *More like this* in the book preview — powered by a hybrid content + collaborative-filtering model with popular/trending fallbacks |
| 📱 **Responsive** | Designed for phones, tablets and desktops, with swipeable book rows and bottom-sheet dialogs on mobile |
| ♿ **Accessible** | Keyboard focus styles, screen-reader labels, and reduced-motion support |

---

## Tech stack

| Layer | Technology |
|---|---|
| **Backend** | Java 17 · Spring Boot 4 · Spring Security (JWT) · Spring Data JPA / Hibernate · Maven |
| **Recommender** | Python 3.12 · FastAPI · content-based + collaborative-filtering artifacts (Book-Crossing, validated in Colab) |
| **Database** | SQLite for local development · PostgreSQL on [Neon](https://neon.com) in production |
| **Frontend** | React 19 · Vite 8 · React Router (HashRouter) · Fraunces & Manrope fonts · Font Awesome |
| **Book data** | [Google Books API](https://developers.google.com/books) |
| **Hosting** | [Render](https://render.com) — Static Site for React, Docker web services for Java + Python · [Neon](https://neon.com) Postgres · all free tier |
| **Tests** | pytest (recommender) · Maven build · Vite build + oxlint (frontend) |

---

## How it works

```mermaid
flowchart LR
    U["Browser<br/>(React · bookifyme-web)"] -->|"HTTPS /api/* · Bearer JWT"| S["Spring Boot API<br/>(bookifyme-api)"]
    S -->|"JPA / Hibernate"| D[("PostgreSQL · Neon<br/>(SQLite locally)")]
    S -->|"HTTPS + X-Internal-Key"| R["Python recommender<br/>(bookifyme-recommender)"]
    S -->|"HTTPS + API key"| G["Google Books API"]
```

- The browser only ever talks to **the Java backend**. The Google API key and the internal recommender key live on the server and are never sent to visitors.
- The **Python recommender** is called only by Java (never by the browser). If it is down or cold-starting, Java falls back to popular books / Google Books trending so the UI keeps working.
- Search results are cached in the database, so books that are added to shelves can be looked up quickly later.

### Recommendation engine

1. **Signals** — every shelf action and preview is recorded in an append-only interaction log:

   | Signal | Weight |
   |---|---|
   | Finished a book | `5.0` |
   | Currently reading | `3.0` |
   | Want to read | `1.5` |
   | Preview opened (deduped per book per 24 h) | `0.5` |

   Readers also pick favourite genres during onboarding or from **For you → Tune your genres**.

2. **Offline artifacts (Colab)** — content-based neighbours (TF-IDF / cosine similarity) and collaborative-filtering neighbours (item–item) are built on the Book-Crossing dataset and shipped in `recommender/artifacts/` (~16 MB, tracked on purpose so Docker builds include them).

3. **Sync** — Java pushes a snapshot of the catalog + per-user signals to `POST /internal/sync` on startup, after shelf/genre changes, and on demand. Python fuzzy-matches Google Books titles/authors against Book-Crossing titles (`match_rate` is reported in the sync stats).

4. **Blend** — `POST /internal/recommend` blends 55% content-based and 45% collaborative-filtering scores across the reader's weighted seed books; `POST /internal/similar` does the same for one seed ("More like this").

5. **Graceful fallback chain** — `hybrid` / `content+cf` → `cached` (last good per-user feed, 5-minute TTL) → `popular_fallback` (DB popular → Google Books trending) → `trending_fallback` / `category_fallback` for similar books. Recommendation failures never break the UI.

---

## Project structure

```
BookifyMe/
├── frontend/                        React 19 + Vite SPA (see frontend/README.md)
│   ├── src/
│   │   ├── api/                     fetch client (JWT, error handling) + endpoint modules
│   │   ├── components/              layout, book cards, modals, recommendations UI
│   │   ├── context/                 auth, theme, toasts
│   │   ├── pages/                   Home, Browse, Categories, ForYou, MyBooks, Community, Profile
│   │   ├── hooks/  lib/  routes/  styles/  data/
│   │   └── main.jsx  App.jsx
│   ├── public/                      icons, logo
│   ├── .env                         VITE_API_BASE_URL=/api (dev default)
│   ├── .env.production.example      production build template
│   └── README.md
├── recommender/                     Python FastAPI recommender
│   ├── app/                         main.py, model.py, config.py, normalization.py, schemas.py
│   ├── artifacts/                   CB/CF artifacts + metadata (tracked, ~16 MB)
│   ├── scripts/                     export_snapshot.py, push_snapshot.py
│   ├── tests/                       pytest suite
│   ├── colab_build_artifacts.py     Colab notebook script that builds the artifacts
│   ├── Dockerfile · .dockerignore · requirements.txt · pytest.ini
│   └── README.md
├── docs/                            README screenshots
├── src/main/java/com/example/BookifyMe/
│   ├── controller/                  REST endpoints (auth, books, bookshelf)
│   ├── model/                       JPA entities
│   ├── repository/                  Spring Data repositories
│   ├── recommendation/              controllers, services, client, config for recommendations,
│   │                                interactions, genre preferences, previews and snapshot sync
│   ├── security/                    JWT filter, token service, CORS, SecurityConfig
│   └── service/                     business logic and the Google Books client
├── src/main/resources/
│   ├── static/                      Legacy bundled page (index.html) + images
│   ├── application.properties       Shared settings (no secrets)
│   └── application-prod.properties  Production database + recommender + CORS settings
├── DEPLOYMENT.md                    Hosted deployment guide + smoke checklist
├── Dockerfile                       Render image for the Java API
├── .dockerignore · .gitignore
├── secrets.example.properties       Template for local secrets
└── pom.xml
```

---

## Run it locally

### Prerequisites

| Tool | Version | Check with |
|---|---|---|
| JDK | 17 or newer | `java -version` |
| Maven | 3.9+ (or the included `./mvnw` wrapper) | `mvn -v` |
| Python | 3.11+ (3.12 in the Docker image) | `python --version` |
| Node.js | 20.19+ or 22.12+ (for Vite 8) | `node --version` |
| Git | any recent version | `git --version` |

You'll also need a free **Google account** for the Books API key.

### 1. Clone the repository

```bash
git clone https://github.com/Sharmahoney201/BookifyMe.git
cd BookifyMe
```

### 2. Get a Google Books API key

The API key is **required**: Google refuses anonymous Books API requests.

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and sign in.
2. Click the **project picker → New project**, name it (for example `BookifyMe`), and create it. Make sure it's selected at the top.
3. Go to **APIs & Services → Library**, search for **Books API**, and click **Enable**.
4. Go to **APIs & Services → Credentials → Create credentials → API key**, and copy the key.
5. Click the key to edit it:
   - **Application restrictions:** `None` (the key is used by the server, not a browser)
   - **API restrictions:** `Restrict key` → tick **Books API** only
   - Click **Save**.
6. Check your quota under **APIs & Services → Books API → Quotas & System Limits**. *Queries per day* should be above 0 (new projects usually get 1,000).

> [!TIP]
> **It's free.** The Books API costs nothing, and you don't need a billing account. If you ever reach the daily limit, Google simply rejects searches until the next day. Nothing is charged. Keep billing **off** on this project to guarantee it.

### 3. Create a JWT secret

This is a long random value that signs login tokens. You don't look it up anywhere; you generate it:

<details>
<summary><b>Windows (PowerShell)</b></summary>

```powershell
[Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }))
```
</details>

<details>
<summary><b>macOS / Linux</b></summary>

```bash
openssl rand -base64 64
```
</details>

### 4. Create your secrets file

Copy the template:

<details>
<summary><b>Windows (PowerShell)</b></summary>

```powershell
Copy-Item secrets.example.properties secrets.properties
```
</details>

<details>
<summary><b>macOS / Linux</b></summary>

```bash
cp secrets.example.properties secrets.properties
```
</details>

Open `secrets.properties` and fill it in:

```properties
google.books.api.key=PASTE_YOUR_GOOGLE_KEY
jwt.secret.key=PASTE_YOUR_GENERATED_SECRET
```

> [!IMPORTANT]
> `secrets.properties` is listed in `.gitignore`, so it is never committed. Never put real keys in `application.properties` or any other committed file.

### 5. Run the Java API

```bash
mvn spring-boot:run
```

Then open **http://localhost:8081** for the legacy bundled page (the modern UI is the React app below). On first start, a local SQLite database (`bookifyme.db`) is created in the project folder and all tables are created automatically. No database setup is needed.

### 6. Run the full stack (recommended)

The modern UI lives in `frontend/` and the recommender in `recommender/`. Run all three in separate terminals from the project root:

```powershell
# Terminal 1 — Python recommender (:8000), internal only
cd recommender
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Spring Boot API (:8081)
.\mvnw.cmd spring-boot:run

# Terminal 3 — React dev server (:5173, proxies /api to :8081)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** for the React app. Everything still works if the recommender isn't running: recommendation rows fall back to popular books. The default `.env.example` recommender key (`dev-secret-change-me`) already matches the Java default.

On macOS/Linux use `source .venv/bin/activate` / `.venv/bin/python` in Terminal 1 and `./mvnw spring-boot:run` in Terminal 2. See `frontend/README.md` and `recommender/README.md` for details.

<details>
<summary><b>Optional: run against PostgreSQL locally</b></summary>

To test the production database setup on your machine, set these variables **in the same terminal** before starting:

**Windows (PowerShell)**
```powershell
$env:SPRING_PROFILES_ACTIVE="prod"
$env:DB_URL="jdbc:postgresql://YOUR-HOST/neondb?sslmode=require"
$env:DB_USERNAME="YOUR-USER"
$env:DB_PASSWORD="YOUR-PASSWORD"
mvn spring-boot:run
```

**macOS / Linux**
```bash
export SPRING_PROFILES_ACTIVE=prod
export DB_URL="jdbc:postgresql://YOUR-HOST/neondb?sslmode=require"
export DB_USERNAME="YOUR-USER"
export DB_PASSWORD="YOUR-PASSWORD"
mvn spring-boot:run
```

These variables last only for that terminal window. A new window goes back to SQLite.
</details>

---

## Configuration reference

Every setting can be supplied as an **environment variable** (production) or, locally, in **`secrets.properties`**.

### Java API

| Environment variable | Property | Required | Description |
|---|---|:---:|---|
| `GOOGLE_BOOKS_API_KEY` | `google.books.api.key` | ✅ | Google Books API key |
| `JWT_SECRET` | `jwt.secret.key` | ✅ | Long random value used to sign login tokens |
| `JWT_EXPIRATION_MS` | `jwt.expiration.ms` | | How long a login lasts, in milliseconds. Default `86400000` (24 hours) |
| `PORT` | `server.port` | | Web server port. Default `8081`. Render sets this automatically |
| `SPRING_PROFILES_ACTIVE` | n/a | Prod | Set to `prod` to use PostgreSQL instead of SQLite |
| `DB_URL` | `spring.datasource.url` | Prod | JDBC URL, e.g. `jdbc:postgresql://<your-neon-host>/neondb?sslmode=require` |
| `DB_USERNAME` | `spring.datasource.username` | Prod | Database user |
| `DB_PASSWORD` | `spring.datasource.password` | Prod | Database password |
| `CORS_ALLOWED_ORIGINS` | `app.cors.allowed-origins` | Prod | Comma-separated frontend origins allowed to call the API, e.g. `https://bookifyme-web.onrender.com`. Default `*` (fine for local dev) |
| `RECOMMENDER_BASE_URL` | `recommender.base-url` | | Python recommender base URL. Default `http://localhost:8000` |
| `RECOMMENDER_INTERNAL_KEY` | `recommender.internal-key` | Prod | Shared secret sent as `X-Internal-Key`. Must match the Python service's `INTERNAL_API_KEY`. Default locally `dev-secret-change-me`, empty in `prod` |
| `RECOMMENDER_SYNC_ON_STARTUP` | `recommender.sync-on-startup` | | Push a catalog + signals snapshot to the recommender on boot. Default `true` |
| `RECOMMENDER_CONNECT_TIMEOUT`, `RECOMMENDER_READ_TIMEOUT`, `RECOMMENDER_SYNC_READ_TIMEOUT`, `RECOMMENDER_CACHE_TTL` | `recommender.*` | | Optional tuning. Defaults: `1500ms`, `4000ms`, `30000ms`, `300s` |

### Python recommender

| Environment variable | Required | Description |
|---|:---:|---|
| `INTERNAL_API_KEY` | Prod | Shared secret required as `X-Internal-Key` on `/internal/*`. Empty = open (with a startup warning) — never expose that |
| `ARTIFACTS_DIR` | | Folder with the CB/CF artifacts. Default `artifacts` (Docker: `/app/artifacts`) |
| `LOG_LEVEL` | | `INFO`, `DEBUG`, … Blank or invalid values fall back to `INFO` |
| `PORT` | | Port to listen on. Default `8000`. Render injects it automatically |

### Frontend

| Environment variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Base URL for frontend API calls: `/api` with the Vite dev proxy; `https://bookifyme-api.onrender.com/api` for production. **Baked in at build time** — rebuild/redeploy after changing it |

---

## Branching workflow

| Branch | Purpose |
|---|---|
| `dev` | Day-to-day development and testing |
| `main` | Stable, tested code |
| `prod` | What's live. Render deploys **only** this branch (Static Site + Java API + Python recommender) |

```mermaid
flowchart LR
    A["dev<br/>daily work"] -->|"merge when tested"| B["main<br/>stable"]
    B -->|"merge to release"| C["prod<br/>live"]
    C -->|"auto-deploy"| R(("Render"))
```

**Daily work:**

```bash
git switch dev
# make changes, test locally
git add .
git commit -m "Describe the change"
git push
```

**Releasing to the live site:**

```bash
git switch main
git merge dev
git push

git switch prod
git merge main
git push          # Render redeploys automatically

git switch dev    # back to development
```

Pushing to `dev` or `main` never changes the live site. Only `prod` does.

---

## Deploy for free

The live stack runs entirely on free tiers:

| Piece | Host | Live instance |
|---|---|---|
| React app | Render Static Site | https://bookifyme-web.onrender.com/ |
| Java API | Render (Docker) | https://bookifyme-api.onrender.com |
| Python recommender | Render (Docker) | https://bookifyme-recommender.onrender.com |
| PostgreSQL | Neon | private database `neondb` (Singapore) |

> [!NOTE]
> **Full step-by-step instructions, environment matrix, smoke checklist and troubleshooting live in [`DEPLOYMENT.md`](DEPLOYMENT.md).**

### Quick version

1. **Create the database on Neon** — copy the connection string and split it into three values:

   | Variable | Value |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://<your-neon-host>/neondb?sslmode=require` — add `jdbc:` at the start, and remove `USER:PASSWORD@` and `&channel_binding=require`. `HOST`/`USER`/`PASSWORD` in the docs are placeholders; leaving them in makes Java crash with `UnknownHostException: HOST` |
   | `DB_USERNAME` | `<your-neon-user>` |
   | `DB_PASSWORD` | `<your-neon-password>` |

   Use the **direct** (non-pooled) host — no `-pooler` in the hostname. Java already pools connections with HikariCP, and Neon's transaction pooler can break Hibernate's `ddl-auto=update`.

2. **Deploy the Python recommender on Render** — **New → Web Service** → this repository. Root Directory `recommender`, Runtime Docker, Health Check Path `/health`, region same as Neon, Free instance. Environment: `INTERNAL_API_KEY` (long random secret), optionally `LOG_LEVEL=INFO`. It starts with `catalog_books: 0` until Java syncs.

3. **Deploy the Java API on Render** — branch `prod`, Runtime Docker (root `Dockerfile`). Environment:

   | Key | Value |
   |---|---|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | from step 1 |
   | `GOOGLE_BOOKS_API_KEY` | your Google key |
   | `JWT_SECRET` | a **newly generated** secret (don't reuse your local one) |
   | `RECOMMENDER_BASE_URL` | `https://bookifyme-recommender.onrender.com` (your Python service URL, no trailing slash / no `/api`) |
   | `RECOMMENDER_INTERNAL_KEY` | the same value as Python `INTERNAL_API_KEY` |
   | `CORS_ALLOWED_ORIGINS` | `https://bookifyme-web.onrender.com` (your Static Site origin, no trailing slash) |

4. **Deploy the React frontend on Render Static Site** — **New → Static Site** → this repository. Root Directory `frontend`, Build Command `npm run build`, Publish Directory `dist`, environment `VITE_API_BASE_URL=https://bookifyme-api.onrender.com/api`. The app uses HashRouter, so no rewrite rules are needed.

From then on, every push to `prod` redeploys the Java API, Python recommender and static site automatically.

### Live environment values

These are the values wired up in the current live deployment:

| Service | Variable | Value |
|---|---|---|
| Java API | `RECOMMENDER_BASE_URL` | `https://bookifyme-recommender.onrender.com` |
| Java API | `CORS_ALLOWED_ORIGINS` | `https://bookifyme-web.onrender.com` |
| Java API | `RECOMMENDER_INTERNAL_KEY` | same secret as Python `INTERNAL_API_KEY` |
| Python | `INTERNAL_API_KEY` | shared secret (not committed) |
| Static Site | `VITE_API_BASE_URL` | `https://bookifyme-api.onrender.com/api` |

### Post-deploy smoke test

1. `GET https://bookifyme-recommender.onrender.com/health` → `200`, `dataset_titles: 10544`.
2. `GET https://bookifyme-api.onrender.com/api/recommendations/popular?limit=3` → `200`, `strategy: "popular"`.
3. `GET https://bookifyme-api.onrender.com/api/recommendations/home` without a token → `403`.
4. `GET https://bookifyme-api.onrender.com/api/recommendations/similar/NOPE123` → `200`, `strategy: "empty"` (never 500).
5. Open https://bookifyme-web.onrender.com/ → sign in → genre onboarding appears → save → **Recommended for you** row renders → open a preview → **More like this** loads → add a book to a shelf.
6. CORS: request with `Origin: https://bookifyme-web.onrender.com` is echoed; `Origin: https://evil.example` returns `403`.
7. After syncing (automatic on shelf/genre change, or `POST /api/recommendations/sync` with a JWT), Python `/health` shows `catalog_books > 0` (matched titles) and signed-in feeds switch from `popular_fallback` to `hybrid`.

---

## API reference

**Base URL:** `https://bookifyme-api.onrender.com` (live) · `http://localhost:8081` (local)

| Method | Endpoint | Auth | Description |
|---|---|:---:|---|
| `POST` | `/api/auth/register` | | Create an account: `{ "name", "email", "password" }` |
| `POST` | `/api/auth/login` | | Sign in: `{ "email", "password" }`. Returns a JWT |
| `GET` | `/api/books/search?q=…&limit=…` | | Search books. Optional: `orderBy`, `printType`, `langRestrict` |
| `GET` | `/api/bookshelf` | 🔒 | The signed-in user's shelves |
| `POST` | `/api/bookshelf/add` | 🔒 | Add or move a book: `{ "book_id", "shelf_type" }` |
| `GET` | `/api/bookshelf/stats` | 🔒 | Reading stats |
| `POST` | `/api/books/{googleBookId}/preview` | 🔒 | Record a preview-open signal (deduped per book per 24 h) |
| `GET` | `/api/users/me/genres` | 🔒 | Favourite genres: `{ "genres": [...], "onboardingDone": bool }` |
| `PUT` | `/api/users/me/genres` | 🔒 | Update genres / onboarding: `{ "genres"?, "onboardingDone"? }` |
| `GET` | `/api/recommendations/popular?limit=…` | | Popular books (public fallback feed) |
| `GET` | `/api/recommendations/similar/{googleBookId}?limit=…` | | “More like this” for a book |
| `GET` | `/api/recommendations/home?limit=…` | 🔒 | Personalised Home feed (falls back to popular/trending) |
| `GET` | `/api/recommendations/for-you?limit=…` | 🔒 | Personalised For You feed |
| `POST` | `/api/recommendations/sync` | 🔒 | Push a catalog + signals snapshot to the recommender |
| `GET` | `/api/recommendations/health` | 🔒 | Recommender health as seen by Java |

🔒 Send the header `Authorization: Bearer <token>`.

**Try it live:**

```powershell
# Public: popular feed
curl.exe "https://bookifyme-api.onrender.com/api/recommendations/popular?limit=3"

# Public: similar books for The Da Vinci Code
curl.exe "https://bookifyme-api.onrender.com/api/recommendations/similar/A-AS46wG0p8C?limit=5"

# Signed-in: login and call a protected endpoint
$login = Invoke-RestMethod -Method Post -Uri "https://bookifyme-api.onrender.com/api/auth/login" `
  -ContentType "application/json" -Body '{"email":"YOUR@EMAIL","password":"YOUR_PASSWORD"}'
Invoke-RestMethod -Uri "https://bookifyme-api.onrender.com/api/recommendations/home?limit=5" `
  -Headers @{ Authorization = "Bearer $($login.token)" }
```

The **Python recommender** exposes `GET /health` and `X-Internal-Key`-protected `POST /internal/sync`, `POST /internal/recommend`, `POST /internal/similar`, `GET /internal/debug/resolve` — see [`recommender/README.md`](recommender/README.md). Its OpenAPI docs are at `/docs` but should not be exposed publicly without the key.

---

## Security

- **Secrets stay out of Git.** Real values live only in `secrets.properties` and `recommender/.env` (both git-ignored) locally, and in Render's private environment variables in production. The repo only contains `.example` templates.
- **The Google key stays on the server.** The browser calls this app's own `/api/books/search`; only the backend talks to Google. API error logs mask the key.
- **The key is locked down.** It's restricted to the Books API, and the Google Cloud project has no billing, so even a leaked key can't cost money.
- **Passwords and tokens.** Passwords are hashed with BCrypt; users sign in with JWTs signed by `JWT_SECRET`. Use a separate, long, random secret for each environment, and never rotate it without expecting existing sessions to sign out.
- **The recommender is internal.** The browser never calls Python directly. `/internal/*` requires the shared `X-Internal-Key`; every hosted call is server-to-server. If it is unreachable, Java degrades to popularity/trending fallbacks.
- **CORS is allow-listed in production.** `CORS_ALLOWED_ORIGINS` is set to the deployed frontend origin (`https://bookifyme-web.onrender.com`); unknown origins get `403`. The default `*` is meant for local development only.
- **Security headers** (HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, no-store caching on API responses) are applied by Spring Security.
- **Database connections** use TLS (`sslmode=require`) to Neon and a small HikariCP pool tuned for Neon's idle sleep.

> [!WARNING]
> If a key or password is ever committed or shared publicly, **replace it**: create a new Google key and delete the old one, generate a new JWT secret, and reset the Neon password. Git history keeps old versions of files.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Port 8081 was already in use` | Stop the other process, or start on another port: `$env:PORT=8090` (PowerShell) or `export PORT=8090`, then run again |
| `Could not resolve placeholder '…'` at startup | A required setting is missing. Check `secrets.properties` and the [configuration reference](#configuration-reference) |
| "Couldn't load books" + `429 Too Many Requests` in the log | Check the API key in `secrets.properties`. If the log shows `quota_limit_value: "0"`, that project has no Books API quota; check **Quotas & System Limits** or create a key in a new project |
| `value too long for type character varying` on PostgreSQL | An older database still has length limits. In Neon's **SQL Editor** run:<br>`ALTER TABLE books ALTER COLUMN title TYPE TEXT;`<br>`ALTER TABLE books ALTER COLUMN description TYPE TEXT;`<br>`ALTER TABLE books ALTER COLUMN thumbnail TYPE TEXT;` |
| Code changes don't seem to apply | Rebuild from scratch: `mvn clean spring-boot:run` |
| Sign-in fails | Make sure `jwt.secret.key` / `JWT_SECRET` is set and long (64+ characters) |
| Old logo, icon or covers still showing | Hard refresh with `Ctrl + Shift + R`, or open the site in a private window |
| Recommendation rows show “Popular picks…” / no “More like this” | The recommender is down, cold-starting, or the key is wrong. Check `GET /api/recommendations/health` (signed in) or Python `GET /health`, then `POST /api/recommendations/sync`. See [`DEPLOYMENT.md`](DEPLOYMENT.md) |
| Browser CORS error after deploying the React app | Set `CORS_ALLOWED_ORIGINS` to the exact frontend origin (no trailing slash) and restart/redeploy the Java service |
| Old page showing at the live URL | The React app is hosted on the Render Static Site (`bookifyme-web.onrender.com`); Spring Boot still serves the legacy `static/index.html` at the API root (`/`) |
| Java exits with `UnknownHostException: HOST` | `DB_URL` still contains the guide's placeholder. Use your real Neon host: `jdbc:postgresql://<your-host>/neondb?sslmode=require` |
| Python crashes with `ValueError: Unknown level: ''` | An empty `LOG_LEVEL` env var was set on Render. Delete it or set it to `INFO` (newer code also treats blank values as `INFO`) |
| Python container exits right after start | Check logs; the server listens on `$PORT` injected by the host. Locally the default is `8000` |

---

## Roadmap

- [ ] Save reading-group membership to the database (currently stored only in the browser session)
- [ ] Book detail page with description, ratings and preview
- [ ] Reading goals and progress tracking
- [ ] Server-side caching of popular searches to save API quota
- [ ] "Surprise me" / reading-list export

## Acknowledgements

- Book data and cover images: [Google Books API](https://developers.google.com/books)
- Recommender dataset: [Book-Crossing](http://www2.informatik.uni-freiburg.de/~cziegler/BX/)
- Icons: [Font Awesome](https://fontawesome.com)
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Manrope](https://fonts.google.com/specimen/Manrope)

## License

This project is licensed under the [MIT License](LICENSE).

<div align="center">

**Live:** [bookifyme-web.onrender.com](https://bookifyme-web.onrender.com/) · **API:** [bookifyme-api.onrender.com](https://bookifyme-api.onrender.com) · **Recommender:** [bookifyme-recommender.onrender.com/health](https://bookifyme-recommender.onrender.com/health)

<sub>Built with ☕ and 📚</sub>
</div>
