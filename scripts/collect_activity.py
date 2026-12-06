#!/usr/bin/env python3
"""Refresh github-activity.json from the public events API.

The page's change scene says "GitHub 自己交代的变动". That claim is only true
while this file is fresh. The file is a separate dataset from
github-snapshot.json: one is the public PushEvent window, the other is each
repo's pushed_at field. Keep both, and keep the timestamps visible.

Requires GITHUB_TOKEN in CI (provided by Actions). Locally it can use `gh api`
through the token in the environment; if no token is present the script leaves
the file untouched and exits 0, because a missing token is not a fact change.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
OWNER = "zhanglingshare"


def get(url: str, token: str | None) -> list:
    request = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "ling-studio"})
    if token:
        request.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> int:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        print("no GITHUB_TOKEN; leaving github-activity.json unchanged")
        return 0

    try:
        raw = get(f"https://api.github.com/users/{OWNER}/events/public?per_page=100", token)
    except (urllib.error.URLError, urllib.error.HTTPError) as error:
        print(f"events API failed: {error}", file=sys.stderr)
        return 0

    pushes = []
    for item in raw:
        if item.get("type") != "PushEvent":
            continue
        payload = item.get("payload") or {}
        at = item.get("created_at") or ""
        pushes.append(
            {
                "at": at,
                "day": at[:10],
                "repo": (item.get("repo") or {}).get("name", "").split("/")[-1],
                "full_repo": (item.get("repo") or {}).get("name", ""),
                "size": payload.get("size", 0),
                "ref": payload.get("ref", ""),
                "head": payload.get("head", ""),
                "commit_messages": [c.get("message", "") for c in payload.get("commits", [])][:5],
                "event_id": str(item.get("id", "")),
            }
        )
    pushes.sort(key=lambda item: item["at"])

    by_day: dict[str, list[str]] = defaultdict(list)
    counts: Counter[str] = Counter()
    for push in pushes:
        counts[push["day"]] += 1
        if push["repo"] not in by_day[push["day"]]:
            by_day[push["day"]].append(push["repo"])
    push_by_day = [
        {"day": day, "count": counts[day], "works": by_day[day]}
        for day in sorted(counts)
    ]

    snapshot = json.loads((DATA / "github-snapshot.json").read_text(encoding="utf-8"))
    repo_pushed_at = [
        {
            "repo": repo["name"],
            "pushed_at": repo.get("pushed_at"),
            "updated_at": repo.get("updated_at"),
            "description": repo.get("description") or "",
        }
        for repo in snapshot.get("repos", [])
    ]
    repo_pushed_at.sort(key=lambda item: item.get("pushed_at") or "", reverse=True)

    feed = {
        "schema": "possibility-studio.github-activity.v1",
        "source": "GitHub REST users/{owner}/events/public",
        "owner": OWNER,
        "retrieved_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "note": (
            "这是 GitHub 自己公开的 PushEvent。不是演示年轮。"
            "窗口受公开事件 API 保留期限制（最多 90 天、最近 300 条事件、本文件取最近 100 条），"
            "不等于仓库全部历史。"
        ),
        "grade": "A",
        "push_events": pushes,
        "push_by_day": push_by_day,
        "repo_pushed_at": repo_pushed_at,
    }
    (DATA / "github-activity.json").write_text(json.dumps(feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(pushes)} push events across {len(push_by_day)} days")
    return 0


if __name__ == "__main__":
    sys.exit(main())
