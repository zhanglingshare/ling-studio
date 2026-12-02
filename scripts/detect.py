"""Pure change detection for public GitHub snapshots.

A missing previous snapshot is a baseline, not a zero. Identical SHAs do not
emit an event. This module never turns "no delta" into a productivity score.
"""

from __future__ import annotations

from typing import Any


def repo_index(snapshot: dict[str, Any] | None) -> dict[str, dict[str, Any]]:
    if not snapshot:
        return {}
    repos = snapshot.get("repos") or []
    return {r["name"]: r for r in repos if r.get("name")}


def detect_changes(
    previous: dict[str, Any] | None,
    current: dict[str, Any],
) -> dict[str, Any]:
    """Return a scan record and a list of change events.

    Events are only written when a comparable field differs.
    """
    prev_repos = repo_index(previous)
    curr_repos = repo_index(current)
    current_at = current.get("retrieved_at")
    previous_at = previous.get("retrieved_at") if previous else None
    events: list[dict[str, Any]] = []
    incomparable: list[dict[str, str]] = []

    if previous is None:
        return {
            "scan": {
                "at": current_at,
                "compared_to": None,
                "kind": "baseline",
                "repos_seen": len(curr_repos),
                "changes_recorded": 0,
                "unchanged": [],
                "incomparable": [],
                "note": "第一次建立基线，没有上一份快照可比。不写变化事件，也不把变化数画成 0。",
            },
            "events": [],
        }

    unchanged: list[str] = []
    for name, repo in sorted(curr_repos.items()):
        old = prev_repos.get(name)
        if old is None:
            events.append(
                {
                    "at": current_at,
                    "repo": name,
                    "kind": "appeared",
                    "method": "name",
                    "before": None,
                    "after": {
                        "pushed_at": repo.get("pushed_at"),
                        "branch_sha": repo.get("branch_sha"),
                    },
                    "grade": "A",
                    "note": "上一份快照没有这个公开仓库。这只说明它进入了本次公开列表。",
                }
            )
            continue
        new_sha = repo.get("branch_sha")
        old_sha = old.get("branch_sha")
        if new_sha and old_sha:
            if new_sha != old_sha:
                events.append(
                    {
                        "at": current_at,
                        "repo": name,
                        "kind": "sha_changed",
                        "method": "branch_sha",
                        "before": old_sha,
                        "after": new_sha,
                        "grade": "A",
                        "note": "默认分支 SHA 与上次不同。这不是部署成功，也不是功能合格。",
                    }
                )
            else:
                unchanged.append(name)
            continue
        new_push = repo.get("pushed_at")
        old_push = old.get("pushed_at")
        if new_push and old_push:
            if new_push != old_push:
                events.append(
                    {
                        "at": current_at,
                        "repo": name,
                        "kind": "pushed_at_changed",
                        "method": "pushed_at",
                        "before": old_push,
                        "after": new_push,
                        "grade": "A",
                        "note": "本次没有可比的分支 SHA，改用 pushed_at。一次 push 可以包含多次 commit。",
                    }
                )
            else:
                unchanged.append(name)
            continue
        incomparable.append(
            {
                "repo": name,
                "reason": "前后两份快照都缺少可比较的 branch_sha 与 pushed_at。",
            }
        )

    for name in sorted(set(prev_repos) - set(curr_repos)):
        events.append(
            {
                "at": current_at,
                "repo": name,
                "kind": "left_public_list",
                "method": "name",
                "before": prev_repos[name].get("pushed_at"),
                "after": None,
                "grade": "A",
                "note": "它不在本次公开仓库列表里。不能据此判断仓库被删除、转为私有，或只是接口没有返回。",
            }
        )

    note = (
        "本次没有检出可比较字段的变化。扫描日志记这一句，变化曲线不增加一个 y=0 的点。"
        if not events
        else "只记录前后快照里真正不同的字段。"
    )
    return {
        "scan": {
            "at": current_at,
            "compared_to": previous_at,
            "kind": "comparison",
            "repos_seen": len(curr_repos),
            "changes_recorded": len(events),
            "unchanged_count": len(unchanged),
            "incomparable": incomparable,
            "note": note,
        },
        "events": events,
    }
