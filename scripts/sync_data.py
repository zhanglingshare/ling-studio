#!/usr/bin/env python3
"""Mirror public/data into the two directories GitHub Pages actually serves.

Pages is configured to serve the repository root. The React page fetches
`/ling-studio/data/*.json`; the legacy `docs/` copy exists for the /docs route.
Daily collection writes only `public/data`, so without this mirror the page
keeps showing the last build-time snapshot.

The mirror is a byte copy. It does not invent, merge or reorder fields.
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public" / "data"
TARGETS = [ROOT / "data", ROOT / "docs" / "data"]


def main() -> int:
    if not SOURCE.is_dir():
        print(f"missing source directory: {SOURCE}", file=sys.stderr)
        return 1
    files = sorted(SOURCE.glob("*.json"))
    if not files:
        print("public/data has no json files", file=sys.stderr)
        return 1
    for target in TARGETS:
        target.mkdir(parents=True, exist_ok=True)
        for item in files:
            shutil.copyfile(item, target / item.name)
    print(f"mirrored {len(files)} json files to data/ and docs/data/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
