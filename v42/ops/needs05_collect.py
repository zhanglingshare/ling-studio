#!/usr/bin/env python3
# 05 人类需求与机会场 · 信号采集器（v1）
# 只采「抱怨/求助/替代」语料 + 供给信号：HN 评论、App Store 1-3 星、StackExchange 高票问题、GitHub issue、Product Hunt
# 输出：needs05_raw.json（原始候选，供人工/模型二次归因，不直接上屏）
import json, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/122.0 Safari/537.36")
OUT = []


def get(url, timeout=12):
    r = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(r, timeout=timeout) as f:
        return f.read().decode("utf-8", "ignore")


def clean(t):
    t = re.sub(r"<[^>]+>", "", t or "")
    t = (t.replace("&#x27;", "'").replace("&#x2F;", "/").replace("&quot;", '"')
          .replace("&amp;", "&").replace("&gt;", ">").replace("&lt;", "<"))
    return re.sub(r"\s+", " ", t).strip()


def hn(q, tags="comment", days=10, limit=8):
    url = ("https://hn.algolia.com/api/v1/search_by_date?query=" + urllib.parse.quote(q) +
           "&tags=" + tags + "&hitsPerPage=" + str(limit))
    try:
        d = json.loads(get(url))
    except Exception as e:
        print("[hn]", q, e); return
    cut = time.time() - days * 86400
    for h in d.get("hits", []):
        ts = h.get("created_at_i") or 0
        if ts < cut:
            continue
        txt = clean(h.get("comment_text") or h.get("story_text") or "")
        if len(txt) < 80:
            continue
        OUT.append({"src": "Hacker News", "kind": "complaint", "query": q,
                    "title": (h.get("title") or h.get("story_title") or "")[:120],
                    "text": txt[:420], "url": "https://news.ycombinator.com/item?id=" + str(h.get("objectID")),
                    "ts": ts, "points": h.get("points") or 0})


def appstore(app_id, name, pages=2):
    for p in range(1, pages + 1):
        url = ("https://itunes.apple.com/us/rss/customerreviews/page=%d/id=%s/sortby=mostrecent/json" % (p, app_id))
        try:
            d = json.loads(get(url))
        except Exception as e:
            print("[as]", name, e); return
        es = d.get("feed", {}).get("entry") or []
        if isinstance(es, dict):
            es = [es]
        for e in es:
            if "im:rating" not in e:
                continue
            star = int(e["im:rating"]["label"])
            if star > 3:
                continue
            txt = clean(e.get("content", {}).get("label", ""))
            if len(txt) < 40:
                continue
            OUT.append({"src": "App Store · " + name, "kind": "review", "query": "low-star",
                        "title": clean(e.get("title", {}).get("label", ""))[:90],
                        "text": txt[:420], "url": e.get("link", {}).get("attributes", {}).get("href", ""),
                        "ts": 0, "points": 4 - star, "stars": star})


def se(site, tagged, limit=6, days=10):
    fromdate = int(time.time()) - days * 86400
    url = ("https://api.stackexchange.com/2.3/questions?site=%s&sort=votes&order=desc&pagesize=%d&fromdate=%d%s"
           % (site, limit, fromdate, "&tagged=" + tagged if tagged else ""))
    try:
        d = json.loads(get(url))
    except Exception as e:
        print("[se]", site, e); return
    for q in d.get("items", []):
        OUT.append({"src": "StackExchange · " + site, "kind": "question", "query": tagged or site,
                    "title": clean(q.get("title"))[:120], "text": "",
                    "url": q.get("link"), "ts": q.get("creation_date") or 0, "points": q.get("score") or 0})


def gh(q, limit=5, days=10):
    since = time.strftime("%Y-%m-%d", time.gmtime(time.time() - days * 86400))
    q2 = q + " created:>=" + since
    url = ("https://api.github.com/search/issues?q=" + urllib.parse.quote(q2) +
           "&sort=reactions&order=desc&per_page=" + str(limit))
    r = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/vnd.github+json"})
    try:
        with urllib.request.urlopen(r, timeout=12) as f:
            d = json.loads(f.read().decode())
    except Exception as e:
        print("[gh]", q, e); return
    for it in d.get("items", []):
        OUT.append({"src": "GitHub Issues", "kind": "issue", "query": q,
                    "title": clean(it.get("title"))[:120], "text": clean(it.get("body") or "")[:420],
                    "url": it.get("html_url"), "ts": 0,
                    "points": (it.get("reactions") or {}).get("total_count") or 0})


def main():
    qs = ["I wish it would", "too many tools", "overwhelmed by notifications",
          "can not keep up with AI", "frustrating UX", "context switching"]
    with ThreadPoolExecutor(max_workers=8) as ex:
        ex.map(lambda q: hn(q, "comment"), qs)
        ex.map(lambda a: appstore(a[0], a[1]), [("6448311069", "ChatGPT"), ("1232780281", "Notion"),
                                               ("570060128", "Duolingo"), ("1459969523", "Linear")])
        ex.map(lambda s: se(s[0], s[1]), [("stackoverflow", "productivity"),
                                         ("softwareengineering", None), ("parenting", "education")])
        ex.map(lambda q: gh(q), ['"too many notifications"', '"cognitive load" is:issue'])
    seen, rows = set(), []
    for x in OUT:
        k = (x["url"] or "") + x["title"][:40]
        if k in seen:
            continue
        seen.add(k)
        rows.append(x)
    rows.sort(key=lambda x: -(x.get("points") or 0))
    json.dump(rows, open("needs05_raw.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("采集", len(rows), "条 → needs05_raw.json")


if __name__ == "__main__":
    main()
