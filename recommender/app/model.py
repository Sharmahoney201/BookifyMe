from __future__ import annotations

import json
import logging
from collections import defaultdict
from pathlib import Path
from typing import Iterable

from rapidfuzz import fuzz, process

from .normalization import author_text, normalize_title

log = logging.getLogger(__name__)

CB_WEIGHT = 0.55          # content-based share of the blend
CF_WEIGHT = 0.45          # collaborative share of the blend
NEIGHBOR_LIMIT = 40       # how many neighbours per seed we read from artifacts
MATCH_CUTOFF = 86         # fuzzy title match threshold (0-100)
AUTHOR_CUTOFF = 60        # fuzzy author check threshold (0-100)
SUBSET_RATIO_CUTOFF = 80  # plain ratio needed unless one title fully contains the other


def _load_json(path: Path):
    if not path.exists():
        raise FileNotFoundError(
            f"Missing artifact '{path.name}'. "
            "Run the Colab build script and copy the artifacts folder here."
        )
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


class RecommenderModel:
    """Loads the Colab artifacts and answers recommendation requests.

    Dataset side: Book-Crossing titles (content neighbours + CF neighbours).
    Catalog side: BookifyMe Google Books ids (filled by /internal/sync).
    """

    def __init__(self, artifacts_dir: Path):
        self.artifacts_dir = Path(artifacts_dir)

        self.cb_books = _load_json(self.artifacts_dir / "cb_books.json")
        self.cb_neighbors = _load_json(self.artifacts_dir / "cb_neighbors.json")
        self.cf_neighbors = _load_json(self.artifacts_dir / "cf_neighbors.json")
        self.popular = _load_json(self.artifacts_dir / "popular.json")
        self.book_meta = _load_json(self.artifacts_dir / "book_meta.json")

        self.meta_by_title = {
            row["title"]: row for row in self.book_meta if row.get("title")
        }
        self.dataset_titles = sorted(set(self.cb_neighbors) | set(self.cf_neighbors))
        self.normalized_titles = [normalize_title(t) for t in self.dataset_titles]
        self.norm_to_index = {
            norm: index
            for index, norm in enumerate(self.normalized_titles)
            if norm
        }

        # Filled by /internal/sync
        self.catalog_by_google_id: dict[str, str] = {}
        self.google_id_by_title: dict[str, str] = {}

        log.info(
            "Loaded artifacts: %d dataset titles, %d content rows, %d popular rows",
            len(self.dataset_titles),
            len(self.cb_books),
            len(self.popular),
        )

    # ------------------------------------------------------------------
    # Matching: Google Books book -> dataset title
    # ------------------------------------------------------------------
    def _author_ok(self, dataset_title: str, authors: Iterable[str] | None) -> bool:
        wanted = author_text(authors).strip()
        if not wanted:
            return True
        stored = (self.meta_by_title.get(dataset_title) or {}).get("author") or ""
        if not stored:
            return True
        return fuzz.token_set_ratio(wanted, stored) >= AUTHOR_CUTOFF

    @staticmethod
    def _acceptable_match(norm: str, candidate_norm: str) -> bool:
        """token_set_ratio alone gives 100 for subsets ('... text book' vs 'book'),
        so require either a close plain ratio or one title fully containing the other
        (edition suffixes like 'The Hobbit (Movie Tie-in Edition)')."""
        if fuzz.ratio(norm, candidate_norm) >= SUBSET_RATIO_CUTOFF:
            return True
        short, long_ = (norm, candidate_norm) if len(norm) <= len(candidate_norm) else (candidate_norm, norm)
        return (
            len(short) >= 8
            and len(short.split()) >= 2
            and f" {short} " in f" {long_} "
        )

    def match_title(
        self,
        title: str | None,
        authors: Iterable[str] | None = None,
        cutoff: int = MATCH_CUTOFF,
    ) -> tuple[str | None, float]:
        if not title or not self.dataset_titles:
            return None, 0.0

        norm = normalize_title(title)
        exact = self.norm_to_index.get(norm)
        if exact is not None:
            return self.dataset_titles[exact], 100.0
        if len(norm) < 4:
            return None, 0.0

        matches = process.extract(
            norm,
            self.normalized_titles,
            scorer=fuzz.token_set_ratio,
            limit=5,
            score_cutoff=cutoff,
        )
        for _choice, score, index in matches:
            candidate = self.dataset_titles[index]
            if not self._acceptable_match(norm, self.normalized_titles[index]):
                continue
            if self._author_ok(candidate, authors):
                return candidate, float(score)
        return None, 0.0

    
    def resolve(
        self,
        google_id: str | None = None,
        title: str | None = None,
        authors: Iterable[str] | None = None,
    ) -> tuple[str | None, float, str]:
        if google_id and google_id in self.catalog_by_google_id:
            return self.catalog_by_google_id[google_id], 100.0, "synced_map"
        matched, score = self.match_title(title, authors)
        if matched:
            return matched, score, "fuzzy_title"
        return None, 0.0, "no_match"

    # ------------------------------------------------------------------
    # Sync: Java pushes its catalog; we build Google ID <-> dataset title maps
    # ------------------------------------------------------------------
    def apply_sync(self, snapshot: dict) -> dict:
        catalog = snapshot.get("books") or []
        new_by_google: dict[str, str] = {}
        new_by_title: dict[str, str] = {}
        examples: list[dict] = []

        for book in catalog:
            google_id = (book.get("book_id") or "").strip()
            title = book.get("title") or ""
            if not google_id or not title:
                continue

            matched, score = self.match_title(title, book.get("authors") or [])
            if not matched:
                continue

            new_by_google[google_id] = matched
            new_by_title.setdefault(matched, google_id)
            examples.append(
                {
                    "book_id": google_id,
                    "title": title,
                    "dataset_title": matched,
                    "score": round(score, 2),
                }
            )

        self.catalog_by_google_id = new_by_google
        self.google_id_by_title = new_by_title

        return {
            "catalog_books": len(catalog),
            "matched_books": len(new_by_google),
            "match_rate": round(len(new_by_google) / len(catalog), 3) if catalog else 0.0,
            "examples": sorted(examples, key=lambda item: -item["score"])[:10],
        }

    # ------------------------------------------------------------------
    # Ranking
    # ------------------------------------------------------------------
    def _neighbor_scores(self, dataset_title: str) -> dict[str, float]:
        scores: dict[str, float] = defaultdict(float)

        for neighbor, score in (self.cb_neighbors.get(dataset_title) or [])[:NEIGHBOR_LIMIT]:
            scores[neighbor] += CB_WEIGHT * float(score)
        for neighbor, score in (self.cf_neighbors.get(dataset_title) or [])[:NEIGHBOR_LIMIT]:
            scores[neighbor] += CF_WEIGHT * float(score)

        scores.pop(dataset_title, None)
        return scores

    def _to_items(
        self,
        scored: dict[str, float],
        limit: int,
        exclude: set[str],
        reason: str,
        seed_title: str | None = None,
    ) -> list[dict]:
        items: list[dict] = []

        for dataset_title, score in sorted(scored.items(), key=lambda pair: -pair[1]):
            google_id = self.google_id_by_title.get(dataset_title)
            if google_id and google_id in exclude:
                continue

            meta = self.meta_by_title.get(dataset_title) or {}
            author = meta.get("author") or ""

            items.append(
                {
                    # May be None when this title is not in BookifyMe's catalog yet.
                    # Java will resolve those via Google Books in Step 2.
                    "book_id": google_id,
                    "title": dataset_title,
                    "authors": [author] if author else [],
                    "score": round(min(1.0, float(score)), 4),
                    "reason": reason,
                    "seed_title": seed_title,
                    "dataset_title": dataset_title,
                }
            )
            if len(items) >= limit:
                break

        return items

    def similar(
        self,
        google_id: str | None,
        title: str | None,
        authors: list[str],
        limit: int,
        exclude: list[str],
    ) -> dict:
        dataset_title, match_score, source = self.resolve(google_id, title, authors)
        if not dataset_title:
            return {
                "items": [],
                "strategy": "no_match",
                "matched_dataset_title": None,
                "match_score": 0.0,
                "match_source": source,
            }

        excluded = set(exclude)
        if google_id:
            excluded.add(google_id)

        items = self._to_items(
            self._neighbor_scores(dataset_title),
            limit,
            excluded,
            reason="similar",
            seed_title=dataset_title,
        )
        return {
            "items": items,
            "strategy": "content+cf",
            "matched_dataset_title": dataset_title,
            "match_score": round(match_score, 2),
            "match_source": source,
        }

    def recommend(
        self,
        context_weights: dict[str, float],
        limit: int,
        exclude: list[str],
    ) -> dict:
        excluded = set(exclude)
        aggregate: dict[str, float] = defaultdict(float)
        seeds_used = 0

        for google_id, weight in context_weights.items():
            dataset_title, _score, _source = self.resolve(google_id=google_id)
            if not dataset_title:
                continue
            seeds_used += 1
            excluded.add(google_id)

            for neighbor, score in self._neighbor_scores(dataset_title).items():
                aggregate[neighbor] += float(weight) * score

        if aggregate:
            items = self._to_items(
                aggregate, limit, excluded, reason="personalized"
            )
            return {
                "items": items,
                "strategy": "hybrid",
                "seeds_used": seeds_used,
                "seeds_total": len(context_weights),
            }

        # Cold start: dataset popularity, mapped into the catalog when possible.
        popular_scores = {
            row["title"]: float(row.get("score", 1))
            for row in self.popular
            if row.get("title")
        }
        top = max(popular_scores.values()) if popular_scores else 1.0
        popular_scores = {
            title: score / top for title, score in popular_scores.items()
        }

        items = self._to_items(
            popular_scores, limit, excluded, reason="popular"
        )
        return {
            "items": items,
            "strategy": "popular_fallback",
            "seeds_used": seeds_used,
            "seeds_total": len(context_weights),
        }