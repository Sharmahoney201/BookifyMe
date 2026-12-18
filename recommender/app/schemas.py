from __future__ import annotations

from pydantic import BaseModel, Field


class SyncBook(BaseModel):
    book_id: str
    title: str = ""
    authors: list[str] = Field(default_factory=list)
    categories: list[str] = Field(default_factory=list)
    description: str = ""
    average_rating: float | None = None
    page_count: int | None = None


class SyncInteraction(BaseModel):
    user_id: int
    book_id: str
    weight: float = 0.0
    updated_at: str | None = None


class SyncUser(BaseModel):
    user_id: int
    favorite_genres: list[str] = Field(default_factory=list)


class SyncRequest(BaseModel):
    books: list[SyncBook] = Field(default_factory=list)
    interactions: list[SyncInteraction] = Field(default_factory=list)
    users: list[SyncUser] = Field(default_factory=list)


class SimilarRequest(BaseModel):
    book_id: str | None = None
    title: str | None = None
    authors: list[str] = Field(default_factory=list)
    limit: int = 8
    exclude_book_ids: list[str] = Field(default_factory=list)


class RecommendRequest(BaseModel):
    user_id: int
    limit: int = 12
    exclude_book_ids: list[str] = Field(default_factory=list)
    context_book_ids: list[str] = Field(default_factory=list)
    context_weights: dict[str, float] = Field(default_factory=dict)
    favorite_genres: list[str] = Field(default_factory=list)