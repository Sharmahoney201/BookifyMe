# Deployment guide

BookifyMe runs as three services plus a database:

```mermaid
flowchart LR
    U["Browser<br/>React app<br/>(Render Static Site / Vercel / Netlify)"] -->|"HTTPS /api/*<br/>Authorization: Bearer JWT"| J["Spring Boot API<br/>(Render, Docker)"]
    J -->|"JPA / Hibernate"| D[("Neon PostgreSQL")]
    J -->|"HTTPS + X-Internal-Key"| P["Python recommender<br/>(FastAPI, Render Docker)"]
    J -->|"HTTPS + API key"| G["Google Books API"]
```

- The browser only ever calls the **Java backend**. The Python recommender is called by Java only.
- If the Python service is down or asleep, Java automatically falls back to popularity / Google Books trending, so the UI keeps working.
- Locally everything still runs without Docker: Spring Boot on `:8081`, Python on `:8000`, Vite on `:5173`.

---

## 0. Prerequisites

- The repository pushed to GitHub (`dev` or `prod` branch — see the branching workflow in `README.md`).
- Accounts on [Neon](https://neon.com) and [Render](https://render.com) — that is all you need if the React app is hosted as a Render Static Site. Vercel/Netlify are optional alternatives for the frontend.
- Three secrets:
  - a Google Books API key,
  - a JWT secret (64+ random characters),
  - an internal recommender key shared by Java and Python.

Generate a random key (PowerShell):

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

> [!IMPORTANT]
> `recommender/artifacts/` (~16 MB) is required at runtime and is copied into the Python Docker image. It is tracked in Git on purpose — make sure it is committed before deploying the recommender.

---

## 1. Create the Neon PostgreSQL database

1. Sign up at [neon.com](https://neon.com) and create a project in the region closest to you (e.g. **AWS Asia Pacific 1 (Singapore)**).
2. Open **Connect**, keep **Connection pooling off**, and copy the connection string. It looks like this — `USER`, `PASSWORD` and `HOST` are **placeholders**, your real string has actual values:
   ```
   postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&channel_binding=require
   ```
3. Split it into three values (add `jdbc:`, drop `USER:PASSWORD@` and `&channel_binding=require`):

   | Variable | Value |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://<your-neon-host>/neondb?sslmode=require` |
   | `DB_USERNAME` | `<your-neon-user>` |
   | `DB_PASSWORD` | `<your-neon-password>` |

   Paste your Neon string into this PowerShell helper to get the exact values (it URL-decodes the password):

   ```powershell
   $neon = "postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&channel_binding=require"  # <- paste your real string
   $u = [uri]$neon
   $user = [uri]::UnescapeDataString($u.UserInfo.Split(':')[0])
   $pass = [uri]::UnescapeDataString($u.UserInfo.Split(':',2)[1])
   "DB_URL      = jdbc:postgresql://$($u.Host)$($u.AbsolutePath)?sslmode=require"
   "DB_USERNAME = $user"
   "DB_PASSWORD = $pass"
   ```

   > [!WARNING]
   > Do not leave `HOST`, `USER` or `PASSWORD` in the Render environment — the app will crash with `java.net.UnknownHostException: HOST`.

---

## 2. Deploy the Python recommender (Render)

1. On [render.com](https://render.com): **New → Web Service** → select this repository.
2. Settings:

   | Setting | Value |
   |---|---|
   | **Root Directory** | `recommender` |
   | **Runtime / Language** | Docker |
   | **Dockerfile Path** | `Dockerfile` |
   | **Health Check Path** | `/health` |
   | **Region** | Same as your Neon database |
   | **Instance type** | Free |

3. Environment variables:

   | Key | Value |
   |---|---|
   | `INTERNAL_API_KEY` | a long random key (same value goes to Java as `RECOMMENDER_INTERNAL_KEY`) |
   | `LOG_LEVEL` | `INFO` (optional) |

   Do **not** set `PORT`; Render sets it automatically and the container listens on `${PORT:-8000}`.
   Do **not** set `ARTIFACTS_DIR`; it is baked into the image as `/app/artifacts`.

4. Deploy. When it is live, open `https://<python-host>/health`:
   ```json
   {"status":"ok","dataset_titles":10544,"catalog_books":0,"artifacts_dir":"/app/artifacts"}
   ```
   `catalog_books` starts at `0` and fills in after the Java backend pushes its first sync.

5. Verify the internal key is enforced:
   ```bash
   curl -i -X POST https://<python-host>/internal/sync -H "Content-Type: application/json" -d "{}"
   # HTTP/1.1 401 Unauthorized
   ```

**Other Docker hosts** (Railway, Fly.io, Koyeb, ...) work the same way: build from `recommender/Dockerfile`, expose the injected `PORT`, set `INTERNAL_API_KEY`, and use `GET /health` as the health check. The image runs as a non-root user and listens on `0.0.0.0`.

---

## 3. Deploy the Java backend (Render)

1. **New → Web Service** → same repository.
2. Settings:

   | Setting | Value |
   |---|---|
   | **Branch** | `prod` (or `dev` if that is your live branch) |
   | **Runtime / Language** | Docker |
   | **Dockerfile Path** | `Dockerfile` (repository root) |
   | **Health Check Path** | `/` (or leave the default; the bundled static page answers 200) |
   | **Region** | Same as Neon / Python |
   | **Instance type** | Free |

3. Environment variables:

   | Key | Value |
   |---|---|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `DB_URL` | from step 1 |
   | `DB_USERNAME` | from step 1 |
   | `DB_PASSWORD` | from step 1 |
   | `GOOGLE_BOOKS_API_KEY` | your Google Books key |
   | `JWT_SECRET` | a **newly generated** secret (don't reuse your local one) |
   | `RECOMMENDER_BASE_URL` | `https://<python-host>` (no trailing slash, no `/api`) |
   | `RECOMMENDER_INTERNAL_KEY` | the **same** value as Python `INTERNAL_API_KEY` |
   | `CORS_ALLOWED_ORIGINS` | `https://<frontend-host>` (set after step 4; comma-separate multiple origins) |

   Optional tuning: `RECOMMENDER_SYNC_ON_STARTUP=false`, `RECOMMENDER_READ_TIMEOUT=4000ms`, `RECOMMENDER_CONNECT_TIMEOUT=1500ms`, `RECOMMENDER_SYNC_READ_TIMEOUT=30000ms`, `RECOMMENDER_CACHE_TTL=300s`.

4. Create the service. The logs should show:
   - `The following 1 profile is active: "prod"`
   - `Started BookifyMeApplication`
   - `Recommender sync 'startup' done: N/M catalog books matched` (or a warning if Python was asleep/unreachable — the app still starts and serves fallbacks).
5. Verify:
   ```bash
   curl "https://<java-host>/api/recommendations/popular?limit=3"
   # {"strategy":"popular","items":[...]}
   ```

`PORT` is injected by Render; locally it defaults to `8081`. `secrets.properties` is not part of the image, so production uses environment variables only.

---

## 4. Deploy the React frontend (Render Static Site)

The frontend is a static Vite build and uses **HashRouter** (`/#/browse`, `/#/for-you`, ...), so no SPA rewrite rules are required. A Render **Static Site** is free, served from a CDN, and does not spin down.

1. On [render.com](https://render.com): **New → Static Site** → select the same repository.
2. Settings:

   | Setting | Value |
   |---|---|
   | **Name** | e.g. `bookifyme-web` |
   | **Branch** | `prod` (or `dev` if that is your live branch) |
   | **Root Directory** | `frontend` |
   | **Build Command** | `npm run build` |
   | **Publish Directory** | `dist` |

3. Environment variable:

   | Key | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<java-host>/api` |

4. Click **Create Static Site**. The first build takes about a minute and gives you `https://<frontend-host>`.

`VITE_API_BASE_URL` is baked in at build time — after changing it (or the backend URL), use **Manual Deploy → Deploy latest commit** (or clear the build cache and deploy) on the static site. Render's current default Node.js version (24.x) works with Vite 8; if your service was created on an older default, set `NODE_VERSION=24.24.0`.

### Finish CORS on the Java service

Back in Render → Java service → Environment, set:

```
CORS_ALLOWED_ORIGINS=https://<frontend-host>
```

Use the exact origin (scheme + host, **no trailing slash**). Multiple origins are comma-separated; wildcard patterns such as `https://*-your-team.vercel.app` also work for preview deployments. Save — Render restarts the service automatically.

### Alternative: Vercel or Netlify

<details>
<summary>Host the frontend outside Render</summary>

**Vercel:** **Add New → Project** → import the repository; Root Directory `frontend`, Framework Preset Vite, Build Command `npm run build`, Output Directory `dist`; add the environment variable `VITE_API_BASE_URL=https://<java-host>/api`; deploy.

**Netlify:** Base directory `frontend`, Build command `npm run build`, Publish directory `frontend/dist`; add `VITE_API_BASE_URL=https://<java-host>/api`.

Then set `CORS_ALLOWED_ORIGINS` on the Java service to that site's origin, as above.

</details>

---

## 5. Post-deploy smoke checklist

| # | Check | Expected |
|---|---|---|
| 1 | `GET https://<python-host>/health` | `200`, `status: ok`, `dataset_titles: 10544`, `catalog_books > 0` after the first Java sync |
| 2 | `POST https://<python-host>/internal/sync` without header | `401` |
| 3 | `GET https://<java-host>/api/recommendations/popular?limit=3` | `200`, `strategy: "popular"` |
| 4 | `GET https://<java-host>/api/recommendations/similar/<matched-id>?limit=4` | `200`, `strategy: "content+cf"` (matched book) or `category_fallback` |
| 5 | `GET https://<java-host>/api/recommendations/home` without a token | `403` |
| 6 | Open the frontend, create an account / sign in | Genre picker appears once; saving updates preferences and closes it; reload shows no modal |
| 7 | Home page (signed in) | “Recommended for you” row with a subtitle; “See all” opens `/#/for-you` |
| 8 | `/#/for-you` → “Tune your genres” | Opens prefilled picker; Cancel discards, Save updates the feed |
| 9 | Preview a matched book (e.g. *The Da Vinci Code*) | Preview opens, “More like this” strip appears; clicking a similar book swaps the preview and scrolls to top |
| 10 | Add / move / finish a book on a shelf | Within a few seconds Java logs a sync; the Home / For You feed refreshes |
| 11 | Browser DevTools → Network | All requests go to `https://<java-host>/api/...`; nothing calls the Python host directly |
| 12 | Stop/suspend the Python service and reload Home + For You | `strategy: "popular_fallback"` / `"trending_fallback"`; UI renders popular picks with no errors or toast spam |
| 13 | `curl -i -H "Origin: https://<frontend-host>" https://<java-host>/api/recommendations/popular?limit=1` | Response includes `Access-Control-Allow-Origin: https://<frontend-host>` |
| 14 | Same request with `-H "Origin: https://evil.example"` | `403`, no `Access-Control-Allow-Origin` |

Manual sync after a Python cold start (signed-in token required):

```bash
curl -X POST https://<java-host>/api/recommendations/sync -H "Authorization: Bearer <JWT>"
# {"status":"ok","stats":{"catalog_books":N,"matched_books":M,"match_rate":...,"examples":[...]}}
```

Get a JWT with `POST https://<java-host>/api/auth/login` (`{"email":"...","password":"..."}`).

---

## 6. Free-tier behaviour and keeping sync fresh

| Service | What to expect |
|---|---|
| **Render web services (Java + Python)** | Sleep after ~15 minutes without traffic; the next request wakes them in about a minute. Java has its own ~50 s cold start on top. Free plans include **750 instance hours per workspace per month**, shared by all free web services. |
| **Render Static Site (React)** | Free, CDN-served, never sleeps. |
| **Neon** | Pauses after 5 minutes of inactivity and wakes in a few seconds. The Java pool is kept small and recycles idle connections. |
| **Google Books** | Daily request quota (usually 1,000/day). Java caches hydrated books in the database. |

**Python cold start vs. catalog:** the recommender keeps its synced catalog in memory only. When Render restarts or wakes the Python service, `/health` reports `catalog_books: 0` until Java syncs again. Until then Java serves popularity/trending fallbacks (by design).

How to re-sync after Python wakes:

- Restart/redeploy the Java service (it syncs on startup), **or**
- Call `POST /api/recommendations/sync` with a valid JWT once `/health` responds, **or**
- Rely on the automatic debounced sync after the next shelf/genre change.

Java's sync timeout is 30 s. If Python is still waking, a manual sync can return `503` — wait for `/health` to answer `200`, then retry.

If you want to reduce cold starts on free tiers, ping the Java `/` URL and the Python `/health` URL every 10–15 minutes with an external cron (e.g. UptimeRobot or cron-job.org). Keep the **750 instance hours per month** limit in mind: keeping two free web services awake around the clock would need ~1,460 hours, so either ping only one, expect occasional sleep, or upgrade a service.

---

## 7. Local Docker verification (optional)

```bash
# Python recommender
docker build -t bookifyme-recommender ./recommender
docker run --rm -p 8000:8000 -e INTERNAL_API_KEY=dev-secret-change-me bookifyme-recommender
curl http://localhost:8000/health

# Java backend (same image Render uses)
docker build -t bookifyme-api .
docker run --rm -p 8081:8081 -e PORT=8081 -e RECOMMENDER_BASE_URL=http://host.docker.internal:8000 -e RECOMMENDER_INTERNAL_KEY=dev-secret-change-me -e JWT_SECRET=<long-secret> -e GOOGLE_BOOKS_API_KEY=<key> bookifyme-api
```

Note: the recommender image runs as a non-root user (`uid 10001`) and must be able to read `/app/artifacts`.

---

## 8. Environment variable matrix

| Variable | Java | Python | Frontend | Notes |
|---|:---:|:---:|:---:|---|
| `SPRING_PROFILES_ACTIVE=prod` | ✅ | | | Enables PostgreSQL profile |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | ✅ | | | Neon connection |
| `GOOGLE_BOOKS_API_KEY` | ✅ | | | Server-only |
| `JWT_SECRET` | ✅ | | | 64+ random chars, per environment |
| `RECOMMENDER_BASE_URL` | ✅ | | | Python base URL, no trailing slash |
| `RECOMMENDER_INTERNAL_KEY` | ✅ | | | Must equal Python `INTERNAL_API_KEY` |
| `INTERNAL_API_KEY` | | ✅ | | Sent by Java as `X-Internal-Key` |
| `PORT` | auto | auto | | Injected by the host (defaults 8081 / 8000) |
| `CORS_ALLOWED_ORIGINS` | ✅ | | | Frontend origin(s), comma-separated |
| `VITE_API_BASE_URL` | | | ✅ | `https://<java-host>/api`, baked at build time |
| `LOG_LEVEL` | | optional | | Python log level, default `INFO` |

---

## 9. Troubleshooting (deployment)

| Problem | Fix |
|---|---|
| Browser console: CORS policy / “No `Access-Control-Allow-Origin`” | Set `CORS_ALLOWED_ORIGINS` on the Java service to the exact frontend origin (no trailing slash) and let it restart |
| Frontend calls `http://localhost:8081` or gets `404` on `/api/...` in production | `VITE_API_BASE_URL` was missing or wrong at build time; set it in the host dashboard and redeploy the frontend |
| Home / For You always show “Popular picks to get you started…” | Java can't reach Python or the catalog is empty: check `RECOMMENDER_BASE_URL`, Python `/health` (`catalog_books`), key match, and Java logs (`Recommender call ... failed`, `Recommender sync ... skipped`) |
| `POST /api/recommendations/sync` returns `503` | Python is unreachable, cold-starting, or the key is wrong. Wait for `/health` → `200`, confirm `RECOMMENDER_INTERNAL_KEY == INTERNAL_API_KEY`, then retry |
| Python logs startup warning about `INTERNAL_API_KEY` | Set `INTERNAL_API_KEY` on the Python service — otherwise `/internal/*` accepts any caller |
| Python crashes with `ValueError: Unknown level: ''` | An empty `LOG_LEVEL` env var was set on Render. Delete it or set it to `INFO` (new code also treats blank values as `INFO`) |
| Java exits with `UnknownHostException: HOST` / `Unable to obtain isolated JDBC connection` | `DB_URL` still contains the guide's placeholder. Replace it with your real Neon host: `jdbc:postgresql://<your-host>/neondb?sslmode=require`, and set the real `DB_USERNAME` / `DB_PASSWORD` (see step 1) |
| Java exits with `password authentication failed` / `database "..." does not exist` | Wrong `DB_USERNAME`/`DB_PASSWORD` (URL-decode special characters) or the database name in `DB_URL` doesn't match your Neon project (`neondb` by default) |
| Java exits with `The connection attempt failed` but the host resolves | Neon is paused/deleted or the project's IP allow-list blocks Render. Open the Neon SQL editor once to wake it, and allow all IPs (Neon has no fixed egress IPs on free plans) |
| Python container exits right after start | Check logs; the server listens on `$PORT` (injected by the host). Locally default is 8000 |
| Sync matches few books | Normal: only titles that fuzzy-match the Book-Crossing artifacts (`match_rate` in the sync stats) get personalised results; the rest use fallbacks |
| Static Site build fails / publish directory missing | Root Directory must be `frontend`, Build Command `npm run build`, Publish Directory `dist`; check the build log for the Node version |
| Free web service suspended mid-month | The workspace used its 750 free instance hours; they reset at the start of the next month, or upgrade the service |
| Users get signed out after a backend deploy | `JWT_SECRET` changed; existing tokens are invalid. Set it once and keep it stable |
