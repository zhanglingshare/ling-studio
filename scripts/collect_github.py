#!/usr/bin/env python3
"""Read public GitHub facts for zhanglingshare and update the studio snapshot.

No model API. No token is written to disk. Unauthenticated runs still detect
changes by comparing pushed_at, and fetch branch SHAs for a small focal set.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from detect import detect_changes  # noqa: E402

OWNER = "zhanglingshare"
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
SNAPSHOT_PATH = DATA / "github-snapshot.json"
CHANGES_PATH = DATA / "changes.json"
SCANS_PATH = DATA / "scans.json"

FOCAL_SHA = {
    "huicheng-simulator",
    "grade7-math-visualized",
    "yutai-demo",
    "parent-vent-observatory",
    "boluo-internal",
    "ling-studio",
    "life-simulator",
}

PAGE_CHECKS = {
    "huicheng-simulator": [
        "https://zhanglingshare.github.io/huicheng-simulator/",
        "https://zhanglingshare.github.io/huicheng-simulator/today.html",
    ],
    "grade7-math-visualized": ["https://zhanglingshare.github.io/grade7-math-visualized/"],
    "yutai-demo": ["https://zhanglingshare.github.io/yutai-demo/"],
    "parent-vent-observatory": ["https://zhanglingshare.github.io/parent-vent-observatory/"],
    "ling-studio": ["https://zhanglingshare.github.io/ling-studio/"],
    "nosurvey-lab": ["https://zhanglingshare.github.io/nosurvey-lab/"],
}

KEEP_ACCOUNT = (
    "login",
    "html_url",
    "name",
    "company",
    "blog",
    "location",
    "bio",
    "twitter_username",
    "public_repos",
    "public_gists",
    "followers",
    "following",
    "created_at",
    "updated_at",
    "hireable",
)


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def auth_header() -> dict[str, str]:
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    headers = {
        "User-Agent": "possibility-studio",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def request_json(url: str) -> tuple[object, dict[str, str], int]:
    req = urllib.request.Request(url, headers=auth_header())
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
            headers = {k: v for k, v in response.headers.items()}
            return payload, headers, response.status
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        raise RuntimeError(f"HTTP {exc.code} for {url}: {detail}") from exc


def head_or_get(url: str) -> dict[str, object]:
    checked_at = now_iso()
    headers = {"User-Agent": "possibility-studio"}
    last_error = "no attempt"
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                if method == "GET":
                    response.read(256)
                return {
                    "url": url,
                    "status": response.status,
                    "method": method,
                    "final_url": response.geturl(),
                    "checked_at": checked_at,
                    "error": None,
                }
        except urllib.error.HTTPError as exc:
            if method == "HEAD" and exc.code in (403, 405, 501):
                last_error = f"HEAD {exc.code}"
                continue
            return {
                "url": url,
                "status": exc.code,
                "method": method,
                "final_url": url,
                "checked_at": checked_at,
                "error": None,
            }
        except Exception as exc:  # noqa: BLE001 — record and try the other method
            last_error = f"{type(exc).__name__}: {exc}"
            continue
    return {
        "url": url,
        "status": None,
        "method": None,
        "final_url": url,
        "checked_at": checked_at,
        "error": last_error,
    }


def slim_repo(raw: dict) -> dict:
    license_info = raw.get("license") or {}
    return {
        "name": raw.get("name"),
        "description": raw.get("description"),
        "html_url": raw.get("html_url"),
        "homepage": raw.get("homepage") or None,
        "created_at": raw.get("created_at"),
        "updated_at": raw.get("updated_at"),
        "pushed_at": raw.get("pushed_at"),
        "stargazers_count": raw.get("stargazers_count"),
        "forks_count": raw.get("forks_count"),
        "open_issues_count": raw.get("open_issues_count"),
        "language": raw.get("language"),
        "license_spdx": license_info.get("spdx_id"),
        "has_pages": raw.get("has_pages"),
        "visibility": raw.get("visibility"),
        "size_kb": raw.get("size"),
        "default_branch": raw.get("default_branch"),
        "archived": raw.get("archived"),
        "fork": raw.get("fork"),
        "topics": raw.get("topics") or [],
        "branch_sha": None,
        "branch_sha_state": "not_fetched",
        "pages_checked": [],
    }


def fetch_sha(name: str, branch: str) -> tuple[str | None, str]:
    url = f"https://api.github.com/repos/{OWNER}/{name}/commits/{branch}"
    try:
        payload, _, _ = request_json(url)
    except Exception as exc:  # noqa: BLE001
        return None, f"error: {exc}"
    if isinstance(payload, dict) and payload.get("sha"):
        return str(payload["sha"]), "fetched"
    return None, "missing_sha"


def load_json(path: Path) -> dict | None:
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> int:
    DATA.mkdir(parents=True, exist_ok=True)
    token_present = bool(os.environ.get("GITHUB_TOKEN", "").strip())
    retrieved_at = now_iso()

    account_raw, account_headers, _ = request_json(f"https://api.github.com/users/{OWNER}")
    repos_raw, repo_headers, _ = request_json(
        f"https://api.github.com/users/{OWNER}/repos?per_page=100&sort=updated&type=owner"
    )
    if not isinstance(account_raw, dict) or not isinstance(repos_raw, list):
        print("unexpected GitHub payload", file=sys.stderr)
        return 1

    account = {key: account_raw.get(key) for key in KEEP_ACCOUNT}
    repos = [slim_repo(item) for item in repos_raw if isinstance(item, dict)]
    for repo in repos:
        want_sha = token_present or repo["name"] in FOCAL_SHA
        if not want_sha:
            repo["branch_sha_state"] = "skipped_to_save_rate_limit"
            continue
        sha, state = fetch_sha(repo["name"], repo["default_branch"] or "main")
        repo["branch_sha"] = sha
        repo["branch_sha_state"] = state
    for repo in repos:
        urls = PAGE_CHECKS.get(repo["name"], [])
        repo["pages_checked"] = [head_or_get(url) for url in urls]

    rate = repo_headers.get("X-RateLimit-Remaining") or account_headers.get("X-RateLimit-Remaining")
    snapshot = {
        "schema": "possibility-studio.github-snapshot.v1",
        "owner": OWNER,
        "retrieved_at": retrieved_at,
        "auth": "github_token_used_not_stored" if token_present else "unauthenticated",
        "rate_limit_remaining": int(rate) if rate and rate.isdigit() else None,
        "sources": [
            {
                "url": f"https://api.github.com/users/{OWNER}",
                "retrieved_at": retrieved_at,
            },
            {
                "url": f"https://api.github.com/users/{OWNER}/repos?per_page=100&type=owner",
                "retrieved_at": retrieved_at,
            },
        ],
        "field_notes": {
            "stargazers_count": "GitHub API 返回的公开星标整数。0 是测到的 0，不是空白。它不是读者数，也不是收入。",
            "open_issues_count": "这个字段包含未关闭的 Pull Request，不只是议题。不要把它读成用户需求条数。",
            "watchers_count": "列表接口里的 watchers_count 与星标重复，本快照不保存、不展示。",
            "size_kb": "GitHub 的 size 单位是 KB，是仓库占用的粗略值，不是代码行数。",
            "pushed_at": "最近一次 push 的时间。一次 push 可以含有多次 commit。时区以 ISO 字符串中的 Z 为准，界面换算到北京时间。",
            "homepage": "仓库设置里的 homepage 字段。空不代表没有 GitHub Pages。请同时看 has_pages。",
            "has_pages": "GitHub 是否为该仓库开启了 Pages。不保证首页返回 200。真正请求过的 URL 在 pages_checked。",
            "branch_sha": "默认分支最新 commit 的 SHA。无令牌时只取焦点仓库，其余标记为 skipped_to_save_rate_limit。",
            "followers": "GitHub 账号的 followers 字段。不是网页读者，不是客户。",
        },
        "account": account,
        "repos": repos,
    }

    previous = load_json(SNAPSHOT_PATH)
    # Ignore a half-written file that is not our schema.
    if previous and previous.get("schema") != snapshot["schema"]:
        previous = None
    detected = detect_changes(previous, snapshot)
    scan = detected["scan"]
    scan["id"] = retrieved_at
    scan["auth"] = snapshot["auth"]
    scan["repos_seen"] = len(repos)
    scan["sha_fetched"] = sum(1 for r in repos if r["branch_sha_state"] == "fetched")
    scan["sha_skipped"] = sum(1 for r in repos if r["branch_sha_state"] != "fetched")

    changes_doc = load_json(CHANGES_PATH) or {
        "schema": "possibility-studio.changes.v1",
        "note": "只有前后快照的可比较字段不同时才追加。没有事件时，曲线保持没有点。空白不是 0。",
        "events": [],
    }
    scans_doc = load_json(SCANS_PATH) or {
        "schema": "possibility-studio.scans.v1",
        "note": "每次扫描都追加一条日志。基线扫描和「没有变化」的扫描都不产生曲线上的点。",
        "scans": [],
    }
    changes_doc["events"].extend(detected["events"])
    scans_doc["scans"].append(scan)

    SNAPSHOT_PATH.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    CHANGES_PATH.write_text(json.dumps(changes_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    SCANS_PATH.write_text(json.dumps(scans_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"wrote snapshot repos={len(repos)} events+={len(detected['events'])} "
        f"sha_fetched={scan['sha_fetched']} auth={snapshot['auth']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
