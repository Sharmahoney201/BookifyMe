# BookifyMe Recommender

Internal FastAPI service that wraps the content-based + collaborative-filtering artifacts
trained on Book-Crossing in Colab (`artifacts/`). It is called **only by the Java backend**;
the browser never talks to it.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | none | Liveness + how many catalog books are currently matched |
| `POST` | `/internal/sync` | `X-Internal-Key` | Replace the synced catalog/interactions/users snapshot from Java (fuzzy matches titles to dataset titles) |
| `POST` | `/internal/recommend` | `X-Internal-Key` | Personalised recommendations from weighted seed books + genres |
| `POST` | `/internal/similar` | `X-Internal-Key` | Content + collaborative “more like this” for one book |
| `GET` | `/internal/debug/resolve` | `X-Internal-Key` | Inspect how a title resolves to a dataset title |

`/internal/*` requires the `X-Internal-Key` header matching `INTERNAL_API_KEY`. If the
variable is empty (local dev only), any caller is accepted and a startup warning is logged.

## Run locally

```powershell
cd recommender
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`.env` (copy from `.env.example`):

```env
INTERNAL_API_KEY=dev-secret-change-me   # must match RECOMMENDER_INTERNAL_KEY in Java
ARTIFACTS_DIR=artifacts
LOG_LEVEL=INFO
PORT=8000
```

Java pushes a snapshot on startup and after shelf/genre changes; you can also trigger it
while signed in with `POST /api/recommendations/sync` on the Java backend.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

## Docker / hosted deployment

```bash
docker build -t bookifyme-recommender ./recommender
docker run --rm -p 8000:8000 -e INTERNAL_API_KEY=change-me bookifyme-recommender
curl http://localhost:8000/health
```

The image copies `artifacts/` and starts `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`
as a non-root user. See `../DEPLOYMENT.md` for the full hosted setup (Render, Railway, Fly.io, ...).

## Artifacts

`artifacts/` (~16 MB) comes from the Colab notebook and is intentionally tracked in Git so
hosted builds contain it:

| File | Contents |
|---|---|
| `book_meta.json` | Book metadata for dataset titles |
| `cb_books.json`, `cb_neighbors.json` | Content-based similarity |
| `cf_neighbors.json` | Collaborative-filtering neighbours |
| `popular.json` | Popularity ranking used as a cold-start/fallback source |
| `meta.json` | Dataset build metadata |
