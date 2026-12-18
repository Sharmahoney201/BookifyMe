import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

HEADERS = {"X-Internal-Key": "test-key"}


def write(path: Path, data) -> None:
    path.write_text(json.dumps(data), encoding="utf-8")


def make_artifacts(tmp_path: Path) -> Path:
    art = tmp_path / "artifacts"
    art.mkdir()

    write(art / "cb_books.json", [
        {"title": "Book A", "author": "Author One", "publisher": "P"},
        {"title": "Book B", "author": "Author One", "publisher": "P"},
        {"title": "Book C", "author": "Author Two", "publisher": "P"},
    ])
    write(art / "cb_neighbors.json", {
        "Book A": [["Book B", 0.9], ["Book C", 0.4]],
        "Book B": [["Book A", 0.9], ["Book C", 0.3]],
        "Book C": [["Book A", 0.4], ["Book B", 0.3]],
    })
    write(art / "cf_neighbors.json", {
        "Book A": [["Book B", 0.8]],
        "Book B": [["Book A", 0.8]],
        "Book C": [],
    })
    write(art / "popular.json", [{"title": "Book A", "score": 10}])
    write(art / "book_meta.json", [
        {"title": "Book A", "author": "Author One", "publisher": "P", "year": "2000", "isbn": "1"},
        {"title": "Book B", "author": "Author One", "publisher": "P", "year": "2001", "isbn": "2"},
        {"title": "Book C", "author": "Author Two", "publisher": "P", "year": "2002", "isbn": "3"},
    ])
    return art


def test_sync_similar_and_recommend(tmp_path):
    settings = Settings(
        artifacts_dir=make_artifacts(tmp_path),
        internal_api_key="test-key",
    )
    app = create_app(settings)

    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["dataset_titles"] == 3

        snapshot = {
            "books": [
                {"book_id": "gA", "title": "Book A", "authors": ["Author One"]},
                {"book_id": "gB", "title": "Book B", "authors": ["Author One"]},
                {"book_id": "gC", "title": "Book C", "authors": ["Author Two"]},
            ],
            "interactions": [],
            "users": [],
        }

        assert client.post("/internal/sync", json=snapshot).status_code == 401

        synced = client.post("/internal/sync", json=snapshot, headers=HEADERS)
        assert synced.status_code == 200
        assert synced.json()["stats"]["matched_books"] == 3

        similar = client.post(
            "/internal/similar",
            json={"book_id": "gA", "limit": 2},
            headers=HEADERS,
        )
        assert similar.status_code == 200
        items = similar.json()["items"]
        assert items[0]["book_id"] == "gB"
        assert items[0]["title"] == "Book B"

        recommend = client.post(
            "/internal/recommend",
            json={
                "user_id": 1,
                "limit": 2,
                "exclude_book_ids": ["gA"],
                "context_book_ids": ["gA"],
                "context_weights": {"gA": 5.0},
            },
            headers=HEADERS,
        )
        assert recommend.status_code == 200
        assert recommend.json()["items"][0]["book_id"] == "gB"