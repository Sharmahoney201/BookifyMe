from __future__ import annotations

import logging
import secrets
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Query

from .config import Settings
from .model import RecommenderModel
from .schemas import RecommendRequest, SimilarRequest, SyncRequest

log = logging.getLogger("recommender")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        logging.basicConfig(
            level=settings.log_level,
            format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        )
        log.info("Loading artifacts from %s", settings.artifacts_dir)
        if not settings.internal_api_key:
            log.warning(
                "INTERNAL_API_KEY is not set: /internal/* endpoints accept any caller. "
                "Set INTERNAL_API_KEY before exposing this service."
            )
        app.state.settings = settings
        app.state.model = RecommenderModel(settings.artifacts_dir)
        yield

    app = FastAPI(
        title="BookifyMe Recommender",
        version="0.1.0",
        lifespan=lifespan,
    )

    def require_key(x_internal_key: str = Header(default="")) -> None:
        expected = app.state.settings.internal_api_key
        if expected and not secrets.compare_digest(x_internal_key, expected):
            raise HTTPException(status_code=401, detail="Invalid internal API key")

    @app.get("/health")
    def health():
        model: RecommenderModel = app.state.model
        return {
            "status": "ok",
            "dataset_titles": len(model.dataset_titles),
            "catalog_books": len(model.catalog_by_google_id),
            "artifacts_dir": str(model.artifacts_dir),
        }

    @app.post("/internal/sync", dependencies=[Depends(require_key)])
    def sync(payload: SyncRequest):
        stats = app.state.model.apply_sync(payload.model_dump())
        log.info(
            "Sync complete: %s/%s catalog books matched",
            stats["matched_books"],
            stats["catalog_books"],
        )
        return {"status": "ok", "stats": stats}

    @app.post("/internal/similar", dependencies=[Depends(require_key)])
    def similar(payload: SimilarRequest):
        limit = max(1, min(payload.limit, 50))
        return app.state.model.similar(
            payload.book_id,
            payload.title,
            payload.authors,
            limit,
            payload.exclude_book_ids,
        )

    @app.post("/internal/recommend", dependencies=[Depends(require_key)])
    def recommend(payload: RecommendRequest):
        limit = max(1, min(payload.limit, 50))
        weights = dict(payload.context_weights)
        for google_id in payload.context_book_ids:
            weights.setdefault(google_id, 1.0)
        return app.state.model.recommend(
            weights, limit, payload.exclude_book_ids
        )

    @app.get("/internal/debug/resolve", dependencies=[Depends(require_key)])
    def debug_resolve(
        title: str = Query(..., description="Google Books title to test"),
        author: str | None = Query(default=None),
    ):
        model: RecommenderModel = app.state.model
        matched, score = model.match_title(
            title, [author] if author else None
        )
        return {
            "query": title,
            "author": author,
            "matched_dataset_title": matched,
            "score": round(score, 2),
            "in_catalog": bool(matched and matched in model.google_id_by_title),
        }

    return app


app = create_app()