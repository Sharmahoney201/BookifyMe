"""Push a snapshot JSON to a running recommender. Usage:
    python scripts/push_snapshot.py --snapshot snapshot.json
"""
from __future__ import annotations

import argparse
import json
import urllib.error
import urllib.request


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8000")
    parser.add_argument("--key", default="dev-secret-change-me")
    parser.add_argument("--snapshot", default="snapshot.json")
    args = parser.parse_args()

    with open(args.snapshot, "r", encoding="utf-8") as handle:
        payload = json.load(handle)

    request = urllib.request.Request(
        f"{args.url.rstrip('/')}/internal/sync",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Internal-Key": args.key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            print(json.dumps(json.load(response), indent=2))
    except urllib.error.HTTPError as error:
        print(f"HTTP {error.code}: {error.read().decode('utf-8', 'replace')}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()