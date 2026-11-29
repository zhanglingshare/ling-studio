#!/usr/bin/env python3
# 全仓扫描 · 自动发现 · 多分支（Git 原生协议优先）
#
# 为什么用 ls-remote 而不是 REST：
#   REST /commits 每个仓库每次要 1 次调用，分支一多就吃配速；
#   git ls-remote 一次拿全部分支名 + SHA，不占 API 配额。
#   但 ls-remote 看不到「提交说明/文件差异/是否私有」——这些仍然回落到 REST。
#
# 输出：discovery.json（仓库清单 + 每分支 SHA + 与上次比对的位移）
#      events.json   里追加 repo.discovered / repo.branch / repo.removed 事件（按 event_id 去重）
#
# 用法：python3 discover.py            （增量，跟上次 discovery.json 比）
#       python3 discover.py --full     （重建基线，不产生「变化」事件）
import json, os, subprocess, sys, re
from datetime import datetime, timezone, timedelta

from registry import OWNER, REG

HERE = os.path.dirname(os.path.abspath(__file__))
TZ = timezone(timedelta(hours=8))
NOW = datetime.now(TZ)
FULL = "--full" in sys.argv
if os.environ.get("GH_TOKEN") == "":
    os.environ.pop("GH_TOKEN", None)
TOKEN = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
if not TOKEN:
    try:
        TOKEN = subprocess.run(["gh", "auth", "token"], capture_output=True, text=True, timeout=8).stdout.strip()
    except Exception:
        TOKEN = ""
DISC = os.path.join(HERE, "discovery.json")
EV = os.path.join(HERE, "events.json")
ARCH = os.path.join(HERE, "events_archive.json")


def gh(path):
    p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    if p.returncode != 0:
        return None
    try:
        return json.loads(p.stdout)
    except Exception:
        return None


def list_repos():
    """仅公开仓库；公开工作台不得采集私有元数据。"""
    out, page = [], 1
    while page <= 5:
        b = gh(f"users/{OWNER}/repos?type=owner&per_page=100&sort=updated&page={page}")
        if not b:
            break
        out.extend(r for r in b if not r.get("private") and r.get("owner", {}).get("login", "").lower() == OWNER.lower())
        if len(b) < 100:
            break
        page += 1
    return out


def ls_remote(full):
    """git ls-remote --heads：一次拿全部分支名与 SHA。
    token 通过 GIT_TOKEN 环境变量交给 credential helper，不出现在命令行/日志里。
    失败返回 (None, err)，由调用方回落到 REST。"""
    cmd = ["git"]
    env = dict(os.environ)
    if TOKEN:
        env["GIT_TOKEN"] = TOKEN
        helper = '!f() { echo "username=x-access-token"; echo "password=$GIT_TOKEN"; }; f'
        cmd += ["-c", "credential.helper=", "-c", f"credential.helper={helper}"]
    cmd += ["ls-remote", "--heads", f"https://github.com/{full}.git"]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=90, env=env)
    except subprocess.TimeoutExpired:
        return None, "timeout"
    if p.returncode != 0:
        return None, (p.stderr or "ls-remote failed").strip()[:120]
    refs = {}
    for line in p.stdout.splitlines():
        sha, ref = line.split("\t", 1)
        m = re.match(r"refs/heads/(.+)$", ref)
        if m:
            refs[m.group(1)] = sha
    return refs, None


def branches_via_api(full):
    """ls-remote 不通时回落 REST /branches（私有仓库常见）。"""
    out, page = {}, 1
    while page <= 3:
        b = gh(f"repos/{full}/branches?per_page=100&page={page}")
        if not b:
            break
        for x in b:
            out[x["name"]] = (x.get("commit") or {}).get("sha")
        if len(b) < 100:
            break
        page += 1
    return out or None


def head_commit(full, branch):
    b = gh(f"repos/{full}/commits?sha={branch}&per_page=1")
    if not b:
        return None
    try:
        c = b[0]
        return {
            "sha": c["sha"],
            "sha7": c["sha"][:7],
            "date": c["commit"]["author"]["date"],
            "msg": (c["commit"]["message"] or "").splitlines()[0][:120],
            "author": (c["commit"]["author"]["name"] or "")[:60],
        }
    except Exception:
        return None


def main():
    prev = {}
    if not FULL and os.path.exists(DISC):
        try:
            prev = json.load(open(DISC, encoding="utf-8"))
        except Exception:
            prev = {}
    prev_repos = {r["full_name"]: r for r in (prev.get("repos") or []) if not r.get("private")}

    repos = list_repos()
    if not repos:
        print("!! 列仓库失败：token 无效或无权限。本次不写 discovery.json，保留上次结果。")
        sys.exit(2)

    # 登记表里的 repo名 → project_id（一个仓库可挂多个子项目，这里取主项目）
    mapped = {}
    for pid, (repo, sub, pst) in REG.items():
        if repo and repo not in mapped:
            mapped[repo] = pid

    new_events = []
    out_repos = []
    changed_branches = 0
    new_repos = 0
    missing = []

    for r in repos:
        full = r["full_name"]
        short = full.split("/")[-1]
        default = r.get("default_branch") or "main"
        p = prev_repos.get(full)

        refs, err = ls_remote(full)
        if refs is None:
            refs = branches_via_api(full)
            err = (err or "") + " · 已回落 REST /branches" if refs else err
        if refs is None:
            out_repos.append({
                "full_name": full, "private": bool(r.get("private")), "default_branch": default,
                "pushed_at": r.get("pushed_at"), "branches": [], "error": err,
                "project_id": mapped.get(short), "registered": short in mapped,
                "reachable": False,
            })
            continue

        branches = []
        for br, sha in sorted(refs.items()):
            changed = False
            if p is not None:
                old = next((b["sha"] for b in p.get("branches", []) if b["name"] == br), None)
                changed = (old is not None and old != sha)
                if old is None:
                    changed = True  # 新分支
            branches.append({"name": br, "sha": sha, "changed": changed})
            if changed:
                changed_branches += 1
                if (mapped.get(short) or "") == "studio":
                    continue
                c = head_commit(full, br)
                if c:
                    new_events.append({
                        "event_id": f"gh:{full}:{sha}:{br}",
                        "project_id": mapped.get(short) or ("auto:" + short),
                        "type": "repo.commit",
                        "observed_at": NOW.isoformat(timespec="seconds"),
                        "source": "github-read-only",
                        "simulated": False,
                        "repo": full,
                        "branch": br,
                        "message": f"{'新分支' if br != default else '代码变化'} · {c['msg']}",
                        "evidence_ref": f"github.com/{full}/commit/{sha}",
                    })

        is_new = (p is None) and (not FULL)
        if p is None and not FULL:
            new_repos += 1
            new_events.append({
                "event_id": f"gh:{full}:discovered",
                "project_id": mapped.get(short) or ("auto:" + short),
                "type": "repo.discovered",
                "observed_at": NOW.isoformat(timespec="seconds"),
                "source": "github-read-only",
                "simulated": False,
                "repo": full,
                "branch": default,
                "message": ("已登记仓库首次纳入扫描" if short in mapped else "新仓库 · 尚未登记项目归属"),
                "evidence_ref": f"github.com/{full}",
            })

        out_repos.append({
            "full_name": full, "private": bool(r.get("private")), "default_branch": default,
            "pushed_at": r.get("pushed_at"), "branches": branches,
            "project_id": mapped.get(short), "registered": short in mapped,
            "reachable": True,
        })

    # 上次有、这次没有 → 仓库被删除或转私有后不可见
    seen = {x["full_name"] for x in out_repos}
    for full, p in prev_repos.items():
        if full not in seen:
            # 不公开已转私有或不再可见的仓库标识。
            continue
            missing.append(full)
            new_events.append({
                "event_id": f"gh:{full}:removed:{NOW.strftime('%Y%m%d')}",
                "project_id": mapped.get(full.split('/')[-1]) or ("auto:" + full.split('/')[-1]),
                "type": "repo.removed",
                "observed_at": NOW.isoformat(timespec="seconds"),
                "source": "github-read-only",
                "simulated": False,
                "repo": full,
                "message": "本次扫描拿不到这个仓库（被删除、转私有或权限丢失）",
                "evidence_ref": f"github.com/{full}",
            })

    disc = {
        "schema": "ling-studio.discovery.v1",
        "generated_at": NOW.isoformat(timespec="seconds"),
        "owner": OWNER,
        "counts": {
            "repos": len(out_repos),
            "private": sum(1 for x in out_repos if x["private"]),
            "registered": sum(1 for x in out_repos if x["registered"]),
            "unmapped": sum(1 for x in out_repos if not x["registered"]),
            "branches": sum(len(x["branches"]) for x in out_repos),
            "changed_branches": changed_branches,
            "new_repos": new_repos,
            "unreachable": sum(1 for x in out_repos if not x["reachable"]),
            "removed": len(missing),
        },
        "unmapped": [{"full_name": x["full_name"], "pushed_at": x["pushed_at"], "branches": len(x["branches"])}
                     for x in out_repos if not x["registered"]],
        "repos": out_repos,
    }
    json.dump(disc, open(DISC, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ===== 事件去重合并 =====
    cur = {}
    if os.path.exists(EV):
        try:
            cur = json.load(open(EV, encoding="utf-8"))
        except Exception:
            cur = {}
    arch = {}
    if os.path.exists(ARCH):
        try:
            arch = json.load(open(ARCH, encoding="utf-8"))
        except Exception:
            arch = {}
    arch_ids = set(arch.get("ids") or [])
    allowed_prefixes = tuple("gh:" + r["full_name"] + ":" for r in out_repos)
    arch_ids = {x for x in arch_ids if x.startswith(allowed_prefixes)}

    fresh = []
    for e in new_events:
        if e["event_id"] in arch_ids:
            continue
        if e["event_id"] in {x["event_id"] for x in fresh}:
            continue
        fresh.append(e)

    allowed = {r["full_name"] for r in out_repos}
    keep = [e for e in (cur.get("events") or []) if e.get("repo") in allowed][:40]
    merged = fresh[:20] + keep
    ev = {
        "schema": cur.get("schema") or "ling-studio.events.v2",
        "generated_at": NOW.isoformat(timespec="seconds"),
        "events": merged,
        "heartbeat": cur.get("heartbeat") or {},
        "collectors": cur.get("collectors") or [],
    }
    json.dump(ev, open(EV, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # 归档（只留 event_id 做去重索引，避免无限膨胀）
    aid = list(arch_ids) + [e["event_id"] for e in fresh]
    json.dump({"schema": "ling-studio.events.archive.v1",
               "updated_at": NOW.isoformat(timespec="seconds"),
               "ids": aid[-4000:]},
              open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    print(f"仓库 {len(out_repos)}（私有 {disc['counts']['private']} · 未登记 {disc['counts']['unmapped']}"
          f" · 不可达 {disc['counts']['unreachable']}）")
    print(f"分支 {disc['counts']['branches']} 个，本次变化 {changed_branches} 个 · 新仓库 {new_repos} · 消失 {len(missing)}")
    print(f"新事件 {len(fresh)} 条 → events.json（现有 {len(merged)} 条）")
    for e in fresh[:6]:
        print("  " + e["type"] + " · " + e["repo"] + " · " + e["message"][:52])


if __name__ == "__main__":
    main()
