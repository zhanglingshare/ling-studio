#!/usr/bin/env python3
"""Turn the daily GitHub change log into the town event contract.

Input : public/data/changes.json + github-snapshot.json
Output: public/data/town-events.json  (schema: ling-town.events/v1)

Rules that matter:
- Only repos that already have a character in v3.2 are emitted. A new repo
  without a character is listed under `unmapped` instead of inventing one.
- `simulated` is always false. These are recorded public facts, not a demo.
- Every event carries at least one evidence link back to GitHub.
- A SHA change is not a deployment and not an acceptance test; the summary
  says so instead of implying success.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"

# repo -> character id in v3.2
PROJECT_BY_REPO = {
    "huicheng-simulator": "hc",
    "boluo-simulator": "bl",
    "boluo-internal": "bl",
    "boluo-lab": "bl",
    "huizhou-simulator": "hz",
    "huizhou-radar": "hz",
    "huidong-simulator": "hd",
    "huiyang-simulator": "hy",
    "longmen-simulator": "lm",
    "zhongkai-simulator": "zk",
    "newzk-simulator": "zk",
    "dayawan-industrial-sandbox": "dy",
    "lilin-decision-simulator": "ll",
    "hainan-simulator": "hn",
    "huang-simulator": "huang",
    "shanhai-sandbox": "sh",
    "guanyinge-deck": "gyg",
    "grade7-math-visualized": "math",
    "parent-vent-observatory": "parent",
    "nosurvey-lab": "survey",
    "life-simulator": "career",
    "decision-windtunnel": "wind",
    "yutai-demo": "yt",
}

# repos that are real but are not town characters (the workbench itself)
NOT_A_CHARACTER = {"ling-studio", "zhanglingshare"}

SHORT = {
    "huicheng-simulator": "惠城产业风洞",
    "boluo-simulator": "博罗县风洞",
    "boluo-internal": "博罗 · 内部版",
    "boluo-lab": "博罗 · 实验版",
    "huizhou-simulator": "惠州市风洞",
    "huizhou-radar": "八区情报雷达",
    "huidong-simulator": "惠东沙盘",
    "huiyang-simulator": "惠阳沙盘",
    "longmen-simulator": "龙门沙盘",
    "zhongkai-simulator": "仲恺沙盘",
    "newzk-simulator": "仲恺云实验室",
    "dayawan-industrial-sandbox": "大亚湾沙盒",
    "lilin-decision-simulator": "沥林沙盘",
    "hainan-simulator": "海南对照风洞",
    "huang-simulator": "huang",
    "shanhai-sandbox": "shanhai",
    "guanyinge-deck": "观音阁工作坊",
    "grade7-math-visualized": "看得见的初一数学",
    "parent-vent-observatory": "家长语录大屏",
    "nosurvey-lab": "科研助手",
    "life-simulator": "人生模拟器",
    "decision-windtunnel": "决策风洞母版",
    "yutai-demo": "宇泰概念演示",
    "ling-studio": "工作台自身",
    "zhanglingshare": "个人主页",
}


def load(name: str) -> dict:
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def safe_id(value: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_.:-]", "_", value)[:140]


def short(sha: object) -> str:
    text = str(sha or "")
    return text[:7] if len(text) > 7 else text


def main() -> int:
    changes = load("changes.json")
    snapshot = load("github-snapshot.json")
    repos = {item["name"]: item for item in snapshot.get("repos", [])}
    events = []
    unmapped = []

    for change in changes.get("events", []):
        repo = change.get("repo") or ""
        project_id = PROJECT_BY_REPO.get(repo)
        if not project_id:
            if repo not in NOT_A_CHARACTER:
                unmapped.append(repo)
            continue
        meta = repos.get(repo, {})
        label = SHORT.get(repo, repo)
        kind = change.get("kind")
        at = change.get("at")
        if not at:
            continue

        if kind == "appeared":
            event_id = f"gh-{repo}-appeared-{safe_id(at)}"
            title = f"新公开仓库：{label}"
            summary = (
                f"{repo} 首次出现在公开仓库列表。这只说明它进入了本次公开列表，"
                "不代表已经部署、已经有用户，也不代表功能通过验收。"
            )
            evidence = [{"label": "GitHub 仓库", "ref": meta.get("html_url") or f"https://github.com/zhanglingshare/{repo}"}]
        elif kind == "sha_changed":
            after = short(change.get("after"))
            before = short(change.get("before"))
            event_id = f"gh-{repo}-{safe_id(str(change.get('after')))}"
            title = f"代码更新：{label}"
            summary = (
                f"默认分支 SHA 由 {before or '空'} 变为 {after or '空'}。"
                "SHA 变化不等于部署成功，也不等于功能验收；页面与行为仍需单独检查。"
            )
            if change.get("after"):
                evidence = [
                    {
                        "label": "原始提交（不等于功能验收）",
                        "ref": f"https://github.com/zhanglingshare/{repo}/commit/{change.get('after')}",
                    }
                ]
            else:
                evidence = [{"label": "仓库提交历史", "ref": f"https://github.com/zhanglingshare/{repo}/commits"}]
        elif kind == "pushed_at_changed":
            event_id = f"gh-{repo}-push-{safe_id(at)}"
            title = f"有新的推送：{label}"
            summary = (
                f"pushed_at 由 {change.get('before')} 变为 {change.get('after')}。"
                "一次 push 可以包含多次提交；本次没有可比的分支 SHA，所以用推送时间作证据。"
            )
            evidence = [{"label": "仓库提交历史", "ref": f"https://github.com/zhanglingshare/{repo}/commits"}]
        else:
            event_id = f"gh-{repo}-{safe_id(kind or 'change')}-{safe_id(at)}"
            title = f"仓库变动：{label}"
            summary = f"记录到 {kind}。变动本身不等于结果，需回仓库核对。"
            evidence = [{"label": "GitHub 仓库", "ref": meta.get("html_url") or f"https://github.com/zhanglingshare/{repo}"}]

        events.append(
            {
                "id": event_id,
                "project_id": project_id,
                "kind": "github_change",
                "change_kind": kind,
                "source": "github",
                "simulated": False,
                "occurred_at": at,
                "title": title[:180],
                "summary": summary[:3000],
                "evidence": evidence,
            }
        )

    # stable order: oldest first, so the town plays the story forwards
    events.sort(key=lambda item: item["occurred_at"])

    feed = {
        "schema": "ling-town.events/v1",
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "source": "public/data/changes.json + github-snapshot.json",
        "note": (
            "只包含已有角色的公开仓库变动。simulated 全为 false。"
            "SHA 变化不是部署成功，也不是功能验收。未映射仓库列在 unmapped，不生成人物。"
        ),
        "unmapped": sorted(set(unmapped)),
        "events": events,
    }
    target = DATA / "town-events.json"
    target.write_text(json.dumps(feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(events)} town events; unmapped={sorted(set(unmapped))}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
