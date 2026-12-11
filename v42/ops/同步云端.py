#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把本机今日灵感包（JSON + 配图）同步到 TOS，供云端函数/公网页面实时读取。
幂等：配图按清单去重，JSON 每次覆盖。凭证取自 ~/.ling/cloud.json。
"""
import json, os, subprocess, sys, urllib.request, pathlib

WB = pathlib.Path(__file__).resolve().parent
HOME = pathlib.Path.home()
CFG = json.loads((HOME / ".ling" / "cloud.json").read_text(encoding="utf-8"))
BUCKET = CFG.get("tos_bucket") or "ling-studio-data-2131052103"
BASE = "http://127.0.0.1:43123"
CACHE = HOME / ".ling" / "cache"
MANI = WB / ".runtime" / "tos-synced.txt"

ENV = dict(os.environ)
ENV.pop("VOLC_SESSION_TOKEN", None)
ENV["VOLC_ACCESS_KEY_ID"] = CFG["ak"]
ENV["VOLC_SECRET_ACCESS_KEY"] = CFG["sk"]


def get_pack():
    with urllib.request.urlopen(BASE + "/api/daily", timeout=20) as r:
        d = json.loads(r.read().decode("utf-8"))
    return d.get("pack") or {}


def cp(local, key):
    r = subprocess.run(["ve", "tosutil", "cp", str(local), f"tos://{BUCKET}/{key}"],
                       env=ENV, capture_output=True, text=True, timeout=120)
    return r.returncode == 0


def main():
    pack = get_pack()
    if not pack.get("items"):
        print("no pack, skip")
        return 1
    day = pack["date"]
    # 1) JSON
    src = CACHE / f"daily-{day}.json"
    if not src.exists():
        src.write_text(json.dumps(pack, ensure_ascii=False), encoding="utf-8")
    ok = cp(src, f"daily/daily-{day}.json")
    print("json", "ok" if ok else "fail", day)
    # 2) 配图
    MANI.parent.mkdir(parents=True, exist_ok=True)
    done = set(MANI.read_text(encoding="utf-8").split()) if MANI.exists() else set()
    names = []
    for it in pack.get("items") or []:
        u = it.get("img") or ""
        if u.startswith("/api/img/"):
            names.append(u.rsplit("/", 1)[-1])
    new = 0
    for n in sorted(set(names) - done):
        f = CACHE / n
        if not f.exists():
            continue
        if cp(f, f"img/{n}"):
            with MANI.open("a", encoding="utf-8") as fh:
                fh.write(n + "\n")
            new += 1
    print("img", "new=%d" % new, "total=%d" % len(names))
    return 0


if __name__ == "__main__":
    sys.exit(main())
