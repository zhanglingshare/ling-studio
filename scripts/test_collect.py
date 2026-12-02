#!/usr/bin/env python3
"""Offline tests for change detection. No network."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from detect import detect_changes  # noqa: E402


def repo(name: str, pushed: str, sha: str | None = None) -> dict:
    return {"name": name, "pushed_at": pushed, "branch_sha": sha}


def snap(at: str, repos: list[dict]) -> dict:
    return {"retrieved_at": at, "repos": repos}


def main() -> int:
    baseline = detect_changes(None, snap("2026-12-02T00:00:00Z", [repo("a", "2026-12-01T00:00:00Z", "aaa")]))
    assert baseline["events"] == [], baseline
    assert baseline["scan"]["kind"] == "baseline"
    assert baseline["scan"]["changes_recorded"] == 0

    same = detect_changes(
        snap("2026-12-02T00:00:00Z", [repo("a", "2026-12-01T00:00:00Z", "aaa")]),
        snap("2026-12-03T00:00:00Z", [repo("a", "2026-12-01T00:00:00Z", "aaa")]),
    )
    assert same["events"] == [], same
    assert same["scan"]["kind"] == "comparison"
    assert "y=0" in same["scan"]["note"]

    changed = detect_changes(
        snap("2026-12-02T00:00:00Z", [repo("a", "2026-12-01T00:00:00Z", "aaa")]),
        snap("2026-12-03T00:00:00Z", [repo("a", "2026-12-02T00:00:00Z", "bbb")]),
    )
    assert len(changed["events"]) == 1
    assert changed["events"][0]["kind"] == "sha_changed"
    assert changed["events"][0]["before"] == "aaa"
    assert changed["events"][0]["after"] == "bbb"

    push_only = detect_changes(
        snap("t0", [repo("a", "2026-12-01T00:00:00Z", None)]),
        snap("t1", [repo("a", "2026-12-02T00:00:00Z", None)]),
    )
    assert push_only["events"][0]["method"] == "pushed_at"

    same_push = detect_changes(
        snap("t0", [repo("a", "2026-12-01T00:00:00Z", None)]),
        snap("t1", [repo("a", "2026-12-01T00:00:00Z", None)]),
    )
    assert same_push["events"] == []

    appeared = detect_changes(
        snap("t0", [repo("a", "2026-12-01T00:00:00Z", "aaa")]),
        snap("t1", [repo("a", "2026-12-01T00:00:00Z", "aaa"), repo("b", "2026-12-02T00:00:00Z", "ccc")]),
    )
    kinds = {e["kind"] for e in appeared["events"]}
    assert kinds == {"appeared"}, appeared

    missing = detect_changes(
        snap("t0", [repo("a", None, None)]),
        snap("t1", [repo("a", None, None)]),
    )
    assert missing["events"] == []
    assert missing["scan"]["incomparable"][0]["repo"] == "a"

    print("detect.py: 7 cases passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
