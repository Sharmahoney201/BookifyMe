# Run BookifyMe (all three services)

The project has three parts:

| Part | Folder | Port | Purpose |
|---|---|---|---|
| Spring Boot API | repo root | `8081` | Auth, shelves, Google Books, recommendations API |
| Python recommender | `recommender/` | `8000` | Internal FastAPI service (content + collaborative filtering) |
| React frontend | `frontend/` | `5173` | The UI (Vite dev server proxies `/api` to `8081`) |

## 1. Backend

```powershell
.\mvnw.cmd spring-boot:run
```

## 2. Recommender (optional but recommended)

```powershell
cd recommender
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The recommender is internal: the browser never calls it, and `/internal/*` requires
`X-Internal-Key` (`INTERNAL_API_KEY` here must match `RECOMMENDER_INTERNAL_KEY` for Java;
both default to `dev-secret-change-me` locally). If it isn't running, the app still works —
recommendation feeds fall back to popular / trending books.

Java pushes a snapshot on startup and after shelf/genre changes. To push one manually while
signed in: `POST /api/recommendations/sync`.

## 3. React frontend (dev)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The dev server proxies `/api` to `http://localhost:8081`
(see `frontend/vite.config.js`), so no CORS setup is needed locally.

## Production build (frontend)

```powershell
cd frontend
npm run build
```

Set `VITE_API_BASE_URL` to the deployed Java backend + `/api` before building for production:

```env
VITE_API_BASE_URL=https://your-java-backend.onrender.com/api
```

Vite env vars are baked in at build time, so rebuild/redeploy after changing it. The app uses
HashRouter, so static hosts (Vercel/Netlify) need no rewrite rules.

## Deploying

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the full hosted setup (Neon + Render Java + Render
Python + Vercel/Netlify frontend), smoke checklist and troubleshooting.
