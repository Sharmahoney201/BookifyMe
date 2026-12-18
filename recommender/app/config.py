from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

RECOMMENDER_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(RECOMMENDER_ROOT / ".env")


@dataclass(frozen=True)
class Settings:
    artifacts_dir: Path
    internal_api_key: str
    log_level: str = "INFO"

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            artifacts_dir=Path(
                os.getenv("ARTIFACTS_DIR", str(RECOMMENDER_ROOT / "artifacts"))
            ).expanduser(),
            internal_api_key=os.getenv("INTERNAL_API_KEY", ""),
            log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
        )