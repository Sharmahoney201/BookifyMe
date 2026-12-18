from __future__ import annotations

import re
import unicodedata

_NON_ALNUM = re.compile(r"[^a-z0-9]+")


def normalize_title(value: str | None) -> str:
    """Lowercase, strip accents/punctuation, collapse spaces. Used for matching only."""
    if not value:
        return ""
    text = unicodedata.normalize("NFKD", str(value))
    text = text.encode("ascii", "ignore").decode("ascii")
    text = _NON_ALNUM.sub(" ", text.lower())
    return " ".join(text.split())


def author_text(authors) -> str:
    """Accepts a string or a list of authors and returns one searchable string."""
    if not authors:
        return ""
    if isinstance(authors, str):
        return authors
    return " ".join(str(author) for author in authors if author)