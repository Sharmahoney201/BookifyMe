"""Dev helper: export the BookifyMe SQLite database into the snapshot JSON
expected by the recommender service's ``POST /internal/sync`` endpoint.

Usage (from the repo root):
    python recommender/scripts/export_snapshot.py
    python recommender/scripts/export_snapshot.py --db bookifyme.db --out recommender/snapshot.json

The database is opened read-only. Missing tables/columns (e.g. before the
Spring app has created them) are tolerated and simply produce empty sections.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

SHELF_WEIGHTS = {"finished": 5.0, "reading": 3.0, "wanttoread": 1.5}
PREVIEW_WEIGHT = 0.5
PREVIEW_BONUS_CAP = 1.0


def parse_args() -> argparse.Namespace:
    repo_root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", default=str(repo_root / "bookifyme.db"))
    parser.add_argument("--out", default=str(repo_root / "recommender" / "snapshot.json"))
    return parser.parse_args()


def table_exists(cur: sqlite3.Cursor, name: str) -> bool:
    row = cur.execute(
        "SELECT 1 FROM sqlite_master WHERE type IN ('table', 'view') AND name = ?",
        (name,),
    ).fetchone()
    return row is not None


def to_iso(value: object) -> str | None:
    """SQLite stores timestamps as epoch milliseconds or ISO strings."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        # Heuristic: values > 1e11 are milliseconds.
        seconds = value / 1000.0 if value > 1e11 else float(value)
        return datetime.fromtimestamp(seconds, tz=timezone.utc).isoformat()
    text = str(value).strip()
    if not text:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S"):
        try:
            return datetime.strptime(text, fmt).replace(tzinfo=timezone.utc).isoformat()
        except ValueError:
            continue
    return text


def load_multimap(cur: sqlite3.Cursor, table: str, column: str) -> dict[int, list[str]]:
    result: dict[int, list[str]] = defaultdict(list)
    if not table_exists(cur, table):
        return result
    for book_id, value in cur.execute(f"SELECT book_id, {column} FROM {table}"):
        if value is not None and str(value).strip():
            result[int(book_id)].append(str(value).strip())
    return result


def export_books(cur: sqlite3.Cursor) -> list[dict]:
    if not table_exists(cur, "books"):
        return []
    authors = load_multimap(cur, "book_authors", "authors")
    categories = load_multimap(cur, "book_categories", "categories")

    books = []
    for row in cur.execute(
        "SELECT id, google_books_id, title, description, average_rating, page_count FROM books ORDER BY id"
    ):
        book_id, google_id, title, description, rating, pages = row
        if not google_id or not str(google_id).strip():
            continue
        books.append(
            {
                "book_id": str(google_id).strip(),
                "title": (title or "").strip(),
                "authors": authors.get(int(book_id), []),
                "categories": categories.get(int(book_id), []),
                "description": description or "",
                "average_rating": float(rating) if rating is not None else None,
                "page_count": int(pages) if pages is not None else None,
            }
        )
    return books


def export_interactions(cur: sqlite3.Cursor) -> list[dict]:
    """Aggregate signals per (user, book): current shelf weight + capped preview bonus."""
    book_lookup = {}
    for book_pk, google_id in cur.execute("SELECT id, google_books_id FROM books"):
        if google_id:
            book_lookup[int(book_pk)] = str(google_id).strip()

    merged: dict[tuple[int, str], dict] = {}

    def entry(user_id: int, google_id: str, updated_at: str | None) -> dict:
        key = (user_id, google_id)
        item = merged.setdefault(key, {"user_id": user_id, "book_id": google_id, "weight": 0.0, "updated_at": None})
        if updated_at and (item["updated_at"] is None or updated_at > item["updated_at"]):
            item["updated_at"] = updated_at
        return item

    # 1. Current shelves are the source of truth for their base weight.
    if table_exists(cur, "bookshelves"):
        for user_id, book_pk, shelf_type, updated_at in cur.execute(
            "SELECT user_id, book_id, shelf_type, updated_at FROM bookshelves"
        ):
            google_id = book_lookup.get(int(book_pk))
            if not google_id:
                continue
            weight = SHELF_WEIGHTS.get(str(shelf_type or "").lower(), 0.0)
            if weight <= 0:
                continue
            item = entry(int(user_id), google_id, to_iso(updated_at))
            item["weight"] += weight

    # 2. Preview events add a small capped bonus on top of the shelf signal.
    preview_counts: dict[tuple[int, str], int] = defaultdict(int)
    if table_exists(cur, "book_interactions"):
        for user_id, book_pk, event_type, weight, created_at in cur.execute(
            "SELECT user_id, book_id, event_type, weight, created_at FROM book_interactions"
        ):
            google_id = book_lookup.get(int(book_pk))
            if not google_id:
                continue
            etype = str(event_type or "").upper()
            if etype == "PREVIEWED":
                preview_counts[(int(user_id), google_id)] += 1
                entry(int(user_id), google_id, to_iso(created_at))
            elif etype == "RATED" and weight and (int(user_id), google_id) not in merged:
                # Ratings without a shelf row still count as weak positive signals.
                entry(int(user_id), google_id, to_iso(created_at))["weight"] += float(weight)

    for (user_id, google_id), count in preview_counts.items():
        if (user_id, google_id) in merged:
            item = merged[(user_id, google_id)]
            item["weight"] += min(PREVIEW_BONUS_CAP, count * PREVIEW_WEIGHT)
        else:
            merged[(user_id, google_id)] = {
                "user_id": user_id,
                "book_id": google_id,
                "weight": min(PREVIEW_BONUS_CAP, count * PREVIEW_WEIGHT),
                "updated_at": None,
            }

    return sorted(merged.values(), key=lambda x: (x["user_id"], x["book_id"]))


def export_users(cur: sqlite3.Cursor) -> list[dict]:
    if not table_exists(cur, "users"):
        return []
    genres_by_pref: dict[int, list[str]] = defaultdict(list)
    if table_exists(cur, "user_favorite_genres"):
        for pref_id, genre in cur.execute("SELECT preference_id, genre FROM user_favorite_genres"):
            if genre is not None and str(genre).strip():
                genres_by_pref[int(pref_id)].append(str(genre).strip())

    pref_by_user: dict[int, list[str]] = {}
    if table_exists(cur, "user_preferences"):
        for pref_id, user_id in cur.execute("SELECT id, user_id FROM user_preferences"):
            pref_by_user[int(user_id)] = genres_by_pref.get(int(pref_id), [])

    return [
        {"user_id": int(user_id), "favorite_genres": pref_by_user.get(int(user_id), [])}
        for (user_id,) in cur.execute("SELECT id FROM users ORDER BY id")
    ]


def main() -> None:
    args = parse_args()
    db_path = Path(args.db)
    if not db_path.exists():
        raise SystemExit(f"Database not found: {db_path}")

    connection = sqlite3.connect(f"file:{db_path.as_posix()}?mode=ro", uri=True)
    try:
        cur = connection.cursor()
        snapshot = {
            "books": export_books(cur),
            "interactions": export_interactions(cur),
            "users": export_users(cur),
        }
    finally:
        connection.close()

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"Wrote {out_path}: {len(snapshot['books'])} books, "
        f"{len(snapshot['interactions'])} interactions, {len(snapshot['users'])} users"
    )


if __name__ == "__main__":
    main()
