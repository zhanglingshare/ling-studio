#!/usr/bin/env python3
# 凌哥开发工作台 V0.2 · 感知层（GitHub 只读）
# 原则：
#   1. GitHub 是事实源；只读，不 push、不改权限。
#   2. 快照比对：上次 SHA ≠ 这次 SHA 才算"有变化"。没变化 → 不产生事件、不触发分析。
#   3. 提交 ≠ 部署成功 ≠ 功能合格。观测只记录"有提交"，不推断其它。
#   4. 子项目路径必须核对过；核对不到就标"未连接"，不猜。
# 用法：python3 collect.py            （增量扫描，产出 observations.json + changes.json）
#       python3 collect.py --full     （忽略旧快照，全量重建）
import json, subprocess, sys, os
from datetime import datetime, timezone, timedelta

OWNER = "zhanglingshare"
HERE = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(HERE, "snapshots")
os.makedirs(SNAP, exist_ok=True)
TZ = timezone(timedelta(hours=8))
NOW = datetime.now(TZ)
SINCE = (NOW - timedelta(days=30)).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
FULL = "--full" in sys.argv

# id → (repo, 子路径|None, 路径状态)
# 路径状态: ok=已在 contents API 核对存在; unconfirmed=仓库在但目录对不上; none=主项目无独立仓库
REG = {
    "region":      (None, None, "none"),
    "huizhou":     ("huizhou-simulator", None, "ok"),
    "huicheng":    ("huicheng-simulator", None, "ok"),
    "huiyang":     ("huiyang-simulator", None, "ok"),
    "huidong":     ("huidong-simulator", None, "ok"),
    "boluo":       ("boluo-simulator", None, "ok"),
    "longmen":     ("longmen-simulator", None, "ok"),
    "zhongkai":    ("zhongkai-simulator", None, "ok"),
    "dayawan":     ("dayawan-industrial-sandbox", None, "ok"),
    "lilin":       ("lilin-decision-simulator", None, "ok"),
    "newzk":       ("newzk-simulator", None, "ok"),
    "hainan":      ("hainan-simulator", None, "ok"),
    "math":        ("grade7-math-visualized", None, "ok"),
    "ch1":         ("grade7-math-visualized", "ct1128-chapter1/", "ok"),
    "ch2":         ("grade7-math-visualized", "ct1128-chapter2/", "ok"),
    "ch3":         ("grade7-math-visualized", "ct1128-chapter3/", "ok"),
    "ch4":         ("grade7-math-visualized", "ct1128-chapter4/", "ok"),
    "ch5":         ("grade7-math-visualized", "ct1128-chapter5/", "ok"),
    "ch6":         ("grade7-math-visualized", "ct1129-chapter6/", "ok"),
    "capstone":    ("grade7-math-visualized", "ct1128-capstone-chapters/", "ok"),
    "mistakes":    ("grade7-math-visualized", None, "unconfirmed"),   # 未找到"错题训练"目录，不猜
    "industry":    ("yutai-demo", None, "ok"),
    "xiaoyu":      ("yutai-demo", "yutai-v13-8/", "ok"),
    "devices":     ("yutai-demo", "yutai-v15-capability/", "ok"),
    "ai-office":   ("yutai-demo", None, "ok"),
    "game":        (None, None, "none"),
    "civilization":("life-simulator", None, "ok"),
    "father-son":  ("parent-vent-observatory", None, "ok"),
    "experiment":  ("shanhai-sandbox", None, "ok"),
    "huang":       ("huang-simulator", None, "ok"),
    "radar":       ("huizhou-radar", None, "ok"),
    "windtunnel":  ("decision-windtunnel", None, "ok"),
    "boluo-internal": ("boluo-internal", None, "ok"),
    "huicheng-archive": ("huicheng-simulator-archive", None, "ok"),
    "nosurvey":    ("nosurvey-lab", None, "ok"),
    "profile":     ("zhanglingshare", None, "ok"),
    "studio":      ("ling-studio", None, "ok"),
}
YUTAI = {"industry", "xiaoyu", "devices", "ai-office"}
# 自指仓库：仍观测、仍显示最近提交，但不计入"变化事件"——
# 否则工作台每次替别人提交数据，都会把自己算成一次变化，形成自我触发的死循环。
NO_CHANGE = {"studio"}

def gh(path):
    p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    if p.returncode != 0:
        return None
    try:
        return json.loads(p.stdout)
    except Exception:
        return None

def dt(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(TZ)

def commits(repo, sub):
    q = f"repos/{OWNER}/{repo}/commits?per_page=100&since={SINCE}"
    if sub:
        q += f"&path={sub}"
    out, page = [], 1
    while page <= 3:  # 单页上限 100，最多 3 页，避免把 100 当成真实总数
        b = gh(q + f"&page={page}")
        if not b:
            break
        for c in b:
            try:
                out.append((dt(c["commit"]["author"]["date"]), c["sha"][:7],
                            (c["commit"]["message"] or "").splitlines()[0], c["sha"]))
            except Exception:
                pass
        if len(b) < 100:
            break
        page += 1
    out.sort(key=lambda x: x[0], reverse=True)
    return out

def commit_files(repo, sha, sub):
    """读取该次提交的文件差异（GitHub 只读）。失败返回 (None, False)。"""
    c = gh(f"repos/{OWNER}/{repo}/commits/{sha}")
    if not c or "files" not in c:
        return None, False
    files_all = c.get("files") or []
    keep = []
    for f in files_all:
        path = f.get("filename") or ""
        if sub and not path.startswith(sub):
            continue
        st = f.get("status") or "modified"
        if st not in ("added", "removed", "modified", "renamed", "copied", "changed", "unchanged"):
            st = "modified"
        keep.append({"path": path[:500], "status": st,
                     "additions": int(f.get("additions") or 0),
                     "deletions": int(f.get("deletions") or 0)})
    complete = len(keep) <= 100
    return keep[:100], complete

def last_any(repo):
    """不限时间窗的最后一次提交：用来给"近 30 天无提交"的仓库补真实最后日期。"""
    b = gh(f"repos/{OWNER}/{repo}/commits?per_page=1")
    if not b:
        return None
    try:
        c = b[0]
        return (dt(c["commit"]["author"]["date"]), c["sha"][:7], (c["commit"]["message"] or "").splitlines()[0], c["sha"])
    except Exception:
        return None

def n_ago(d):
    days = int((NOW - d).total_seconds() // 86400)
    return "今天" if days == 0 else "昨天" if days == 1 else f"{days} 天前"

prev_path = os.path.join(SNAP, "latest.json")
prev = {}
if not FULL and os.path.exists(prev_path):
    try:
        prev = json.load(open(prev_path, encoding="utf-8")).get("projects", {})
    except Exception:
        prev = {}

records, changes, snapshot, recent_map = [], [], {}, {}
reach = {}   # 仓库可达性：ok / fail（gh 调用失败或 404）
for r in sorted({v[0] for v in REG.values() if v[0]}):
    reach[r] = "ok" if gh(f"repos/{OWNER}/{r}") is not None else "fail"
for pid, (repo, sub, pst) in REG.items():
    if not repo:
        snapshot[pid] = {"status": "parent"}
        continue
    if reach.get(repo) == "fail":
        snapshot[pid] = {"status": "unreachable", "repo": repo}
        records.append({"project_id": pid, "metric": "commit", "value": "暂时不知道 · 仓库不可达（权限或网络）",
                        "source": "github-read-only", "observed_at": NOW.isoformat(timespec="seconds"),
                        "evidence_ref": f"github.com/{OWNER}/{repo}", "simulated": False})
        continue
    if pst != "ok":
        snapshot[pid] = {"status": "unconfirmed", "repo": repo}
        records.append({"project_id": pid, "metric": "commit", "value": "未连接 · 子项目路径未确认",
                        "source": "github-read-only", "observed_at": NOW.isoformat(timespec="seconds"),
                        "evidence_ref": f"github.com/{OWNER}/{repo}", "simulated": False})
        continue
    cs = commits(repo, sub)
    last = cs[0] if cs else last_any(repo)
    prev_sha = prev.get(pid, {}).get("last_sha")
    recent_map[pid] = [{"ts": int(d.timestamp()), "date": d.strftime("%m-%d %H:%M"), "sha": s_, "msg": m[:80]} for d, s_, m, _full in cs[:5]]
    snap = {"status": "ok", "repo": repo, "path": sub,
            "commits_30d": len(cs),
            "last_sha": last[1] if last else None,
            "last_sha_full": last[3] if last else None,
            "last_date": last[0].strftime("%Y-%m-%d %H:%M") if last else None,
            "last_msg": last[2][:100] if last else None}
    snapshot[pid] = snap
    base = {"project_id": pid, "metric": "commit",
            "source": "github-read-only", "observed_at": NOW.isoformat(timespec="seconds"),
            "simulated": False,
            **({"data_class": "public-development"} if pid in YUTAI else {})}
    if not last:
        records.append({**base, "value": "近 30 天无提交", "evidence_ref": f"github.com/{OWNER}/{repo}"})
        continue
    records.append({**base, "value": f"最近提交 {n_ago(last[0])} · 近30天 {len(cs)}{'+' if len(cs)>=300 else ''} 次",
                    "evidence_ref": f"github.com/{OWNER}/{repo}/commit/{last[1]}"})
    # 变化检测：首轮或 SHA 变了才算变化
    if prev_sha != last[1] and pid not in NO_CHANGE:
        new_cs = []
        for c in cs:  # 按顺序切到上次快照的 SHA 为止，只算真正的新提交
            if prev_sha and c[1] == prev_sha:
                break
            new_cs.append(c)
        changes.append({"project_id": pid, "repo": repo, "path": sub,
                        "prev_sha": prev_sha, "last_sha": last[1],
                        "new_commits": [{"date": d.strftime("%m-%d %H:%M"), "sha": s, "msg": m} for d, s, m, _f in (new_cs or cs[:5])][:5],
                        "first_run": prev_sha is None})

# ===== 变化 → 事件（V0.7 契约：repo.commit 必须带 change，SHA 为 40 位） =====
events = []
repo_of = {pid: (repo, sub) for pid, (repo, sub, _st) in REG.items() if repo}
prev_snap = {k: v for k, v in prev.items()}
for ch in changes:
    pid, repo = ch["project_id"], ch["repo"]
    if pid in NO_CHANGE:
        continue
    sub = (repo_of.get(pid) or (None, None))[1]
    after = (snapshot.get(pid) or {}).get("last_sha_full")
    before = (prev_snap.get(pid) or {}).get("last_sha_full")
    if not after or len(after) != 40:
        continue
    if ch["first_run"]:
        events.append({"event_id": f"gh:{repo}:{after}", "project_id": pid, "type": "repo.baseline",
                       "observed_at": NOW.isoformat(timespec="seconds"), "source": "github-read-only",
                       "simulated": False, "message": f"建立观测基线（不算变化）：{ch.get('last_sha') or after[:7]}",
                       "evidence_ref": f"github.com/{OWNER}/{repo}/commit/{after}",
                       **({"data_class": "public-development"} if pid in YUTAI else {})})
        continue
    files, complete = commit_files(repo, after, sub)
    chg = {"after_sha": after, "range": "head_commit", "files_complete": bool(complete)}
    if before and len(before) == 40 and before != after:
        chg["before_sha"] = before
    if files is not None:
        chg["files"] = files
    head = (ch.get("new_commits") or [{}])[0]
    add = sum(f["additions"] for f in (files or []))
    dele = sum(f["deletions"] for f in (files or []))
    msg = str(head.get("msg") or "有新的提交")[:300]
    note = f"代码变化：{msg}"
    if files is None:
        note += " · 文件清单暂不可得（SHA 已记录）"
    elif files:
        note += f" · {len(files)} 个文件 +{add}/-{dele}" + ("" if complete else "（已截断）")
    else:
        note += " · 该提交未触及登记路径"
    events.append({"event_id": f"gh:{repo}:{after}", "project_id": pid, "type": "repo.commit",
                   "observed_at": NOW.isoformat(timespec="seconds"), "source": "github-read-only",
                   "simulated": False, "message": note[:2000],
                   "evidence_ref": f"github.com/{OWNER}/{repo}/commit/{after}",
                   "change": chg,
                   **({"data_class": "public-development"} if pid in YUTAI else {})})
# 事件要跨轮次保留：与上一版 data.js 的事件合并，按 event_id 去重，保留最近 200 条
events.sort(key=lambda e: e["observed_at"], reverse=True)
_prev_ev = []
try:
    _pd = open(os.path.join(HERE, "data.js"), encoding="utf-8").read()
    if _pd.strip():
        _prev_ev = (json.loads(_pd[len("window.LING_DATA="):].rstrip().rstrip(";")).get("events") or [])
except Exception as e:
    print("读取旧事件失败：", e)
_by_id = {e.get("event_id"): e for e in events}
for e in _prev_ev:
    if e.get("event_id") and e["event_id"] not in _by_id:
        _by_id[e["event_id"]] = e
events = sorted(_by_id.values(), key=lambda e: e.get("observed_at", ""), reverse=True)[:200]
print(f"事件 {len(events)} 条（其中变化 {len([e for e in events if e['type']=='repo.commit'])} 条）")

# ===== 全仓库清点：不区分真项目/模拟项目，只看有没有变化 =====
mapped = {v[0]: pid for pid, v in REG.items() if v[0]}
all_repos = gh("user/repos?per_page=100&sort=pushed&direction=desc") or []
repo_rows, discovered = [], []
for r in all_repos:
    name = r.get("name"); priv = bool(r.get("private"))
    if not name:
        continue
    pid = mapped.get(name)
    s_ok = pid and snapshot.get(pid, {}).get("status") == "ok"
    if s_ok:
        sn = snapshot[pid]
        row = {"name": name, "private": priv, "project_id": pid, "repo": name,
               "last_date": sn.get("last_date"), "last_sha": sn.get("last_sha"),
               "last_msg": sn.get("last_msg"), "commits_30d": sn.get("commits_30d"),
               "changed": any(c["project_id"] == pid and not c["first_run"] for c in changes)}
    else:
        cs = commits(name, None); last = cs[0] if cs else last_any(name)
        pid2 = pid or ("repo:" + name)
        if not pid:
            discovered.append(name)
            snapshot[pid2] = {"status": "ok", "repo": name, "path": None, "commits_30d": len(cs),
                              "last_sha": last[1] if last else None,
                              "last_sha_full": last[3] if last else None,
            "last_sha_full": last[3] if last else None,
                              "last_date": last[0].strftime("%Y-%m-%d %H:%M") if last else None,
                              "last_msg": last[2][:100] if last else None}
            prev_sha2 = prev.get(pid2, {}).get("last_sha")
            recent_map[pid2] = [{"ts": int(d.timestamp()), "date": d.strftime("%m-%d %H:%M"), "sha": s_, "msg": m[:80]} for d, s_, m, _full in cs[:5]]
            if prev_sha2 != (last[1] if last else None):
                changes.append({"project_id": pid2, "repo": name, "path": None, "prev_sha": prev_sha2,
                                "last_sha": last[1] if last else None,
                              "last_sha_full": last[3] if last else None,
            "last_sha_full": last[3] if last else None, "first_run": prev_sha2 is None,
                                "new_commits": [{"date": d.strftime("%m-%d %H:%M"), "sha": s_, "msg": m} for d, s_, m, _full in cs[:5]]})
        row = {"name": name, "private": priv, "project_id": pid2, "repo": name,
               "last_date": last[0].strftime("%Y-%m-%d %H:%M") if last else None,
               "last_sha": last[1] if last else None,
            "last_sha_full": last[3] if last else None, "last_msg": last[2][:100] if last else None,
               "commits_30d": len(cs), "changed": False}
    repo_rows.append(row)
repo_rows.sort(key=lambda x: (x["last_date"] or ""), reverse=True)
print(f"全仓库 {len(repo_rows)} 个 · 新发现 {len(discovered)} 个" + (f"：{', '.join(discovered)}" if discovered else ""))


# 新发现仓库的后续变化必须进入事件流。全仓库发现发生在前面的事件构建之后，
# 因此在此补齐，否则新仓库基线后的第一次变化会被快照覆盖并永久漏报。
for ch in changes:
    pid = ch.get('project_id', '')
    if not pid.startswith('repo:') or ch.get('first_run'):
        continue
    repo_name = ch.get('repo')
    after = (snapshot.get(pid) or {}).get('last_sha_full')
    before = (prev.get(pid) or {}).get('last_sha_full')
    if not after or len(after) != 40:
        continue
    files, complete = commit_files(repo_name, after, None)
    chg = {'after_sha': after, 'range': 'head_commit', 'files_complete': bool(complete)}
    if before and len(before) == 40 and before != after:
        chg['before_sha'] = before
    if files is not None:
        chg['files'] = files
    events.append({'event_id': 'gh:{}:{}'.format(repo_name, after), 'project_id': pid, 'type': 'repo.commit',
        'observed_at': NOW.isoformat(timespec='seconds'), 'source': 'github-read-only',
        'simulated': False, 'message': '新发现仓库代码变化：{}'.format(repo_name),
        'evidence_ref': 'github.com/{}/commit/{}'.format(repo_name, after), 'change': chg})
events.sort(key=lambda e: e.get('observed_at', ''), reverse=True)
events = events[:200]

with open(os.path.join(SNAP, "latest.json"), "w", encoding="utf-8") as f:
    json.dump({"taken_at": NOW.isoformat(timespec="seconds"), "projects": snapshot}, f, ensure_ascii=False, indent=2)
with open(os.path.join(HERE, "observations.json"), "w", encoding="utf-8") as f:
    json.dump({"schema": "ling-studio.observations.v1", "generated_at": NOW.isoformat(timespec="seconds"),
               "collector": "ling-studio-github-readonly/0.2", "records": records}, f, ensure_ascii=False, indent=2)
with open(os.path.join(HERE, "changes.json"), "w", encoding="utf-8") as f:
    json.dump({"generated_at": NOW.isoformat(timespec="seconds"),
               "changed": [c for c in changes if not c["first_run"]],
               "first_run_baseline": [c["project_id"] for c in changes if c["first_run"]]}, f, ensure_ascii=False, indent=2)
# 供页面静态嵌入
# 注意：必须先读旧文件再以 "w" 打开，否则 open 会立刻清空，读到的就是空串
heartbeat = {"taken_at": NOW.strftime("%Y-%m-%d %H:%M"), "taken_ts": int(NOW.timestamp()),
             "repos_total": len(reach), "repos_ok": sum(1 for v in reach.values() if v == "ok"),
             "failed": [k for k, v in reach.items() if v != "ok"],
             "unconfirmed": [k for k, v in snapshot.items() if v.get("status") == "unconfirmed"],
             "unreachable": [k for k, v in snapshot.items() if v.get("status") == "unreachable"]}
prev_obj = {}
try:
    prev_d = open(os.path.join(HERE, "data.js"), encoding="utf-8").read()
    if prev_d.strip():
        prev_obj = json.loads(prev_d[len("window.LING_DATA="):].rstrip().rstrip(";"))
except Exception as e:
    print("读取旧 data.js 失败：", e)
payload = {"observations": records, "snapshot": snapshot, "heartbeat": heartbeat, "recent": recent_map,
           "repos": repo_rows, "changed_ids": [c["project_id"] for c in changes if not c["first_run"]],
           "events": events[-200:],
           "generated_at": NOW.strftime("%Y-%m-%d %H:%M")}
# 保留上一次的认知/视觉结果（由 analyze.py / vision.py 单独更新）
for kk in ("analysis", "vision", "usage_today"):
    if kk in prev_obj:
        payload[kk] = prev_obj[kk]
with open(os.path.join(HERE, "data.js"), "w", encoding="utf-8") as f:
    f.write("window.LING_DATA=" + json.dumps(payload, ensure_ascii=False) + ";\n")

print(f"观测 {len(records)} 条 · 变化 {len([c for c in changes if not c['first_run']])} 项 · 首轮基线 {len([c for c in changes if c['first_run']])} 项")
for pid, s in snapshot.items():
    if s.get("status") == "ok":
        print(f"  {pid:<12} {s['repo']:<26} {str(s['path'] or '-'):<28} 30d={s['commits_30d']:<3} last={s['last_date']}")
    elif s.get("status") == "unconfirmed":
        print(f"  {pid:<12} {s['repo']:<26} 未连接（路径未确认）")


// ===== V0.8 静态事件桥：供 GitHub Pages 前端轮询 =====
// 不需要 API 服务器；GitHub Actions 将真实只读事件发布为同源 events.json。
events_packet = {
    "schema": "ling-studio.events.v2",
    "generated_at": NOW.isoformat(timespec="seconds"),
    "events": events[-200:],
    "heartbeat": {
        "at": NOW.isoformat(timespec="seconds"),
        "status": f"{heartbeat['repos_ok']}/{heartbeat['repos_total']} 个登记仓库可达"
    },
    "collectors": [
        {
            "project_id": pid,
            "status": snap.get("status", "unknown"),
            "at": NOW.isoformat(timespec="seconds"),
            "detail": (snap.get("repo") or "项目组") + (
                f" · 最近提交 {snap.get('last_date')}" if snap.get("last_date") else ""
            )
        }
        for pid, snap in snapshot.items()
    ]
}
with open(os.path.join(HERE, "events.json"), "w", encoding="utf-8") as f:
    json.dump(events_packet, f, ensure_ascii=False, indent=2)
print(f"V0.8 事件桥：events.json 已生成，{len(events_packet['events'])} 条事件")
