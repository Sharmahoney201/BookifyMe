from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

RECOMMENDER_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(RECOMMENDER_ROOT / ".env")


def _env(name: str, default: str = "") -> str:
    """Read an env var, treating unset *or blank* values as the default."""
    return (os.getenv(name) or default).strip()


@dataclass(frozen=True)
class Settings:
    artifacts_dir: Path
    internal_api_key: str
    log_level: str = "INFO"

    def __post_init__(self) -> None:
        level = (self.log_level or "").strip().upper() or "INFO"
        if level not in logging.getLevelNamesMapping():
            level = "INFO"
        object.__setattr__(self, "log_level", level)

    @classmethod
    def from_env(cls) -> "Settings":
        artifacts = _env("ARTIFACTS_DIR")
        return cls(
            artifacts_dir=Path(
                artifacts or str(RECOMMENDER_ROOT / "artifacts")
            ).expanduser(),
            internal_api_key=_env("INTERNAL_API_KEY"),
            log_level=(_env("LOG_LEVEL") or "INFO").upper(),
        )
