"""Daily public-source signals. No invented user quotes, popularity or AI conclusions."""
import json, re, html, datetime, pathlib, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
ROOT=pathlib.Path(__file__).resolve().parents[1]/"v42"
NOW=datetime.datetime.now(datetime.timezone.utc)
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"LingStudioOpportunityWatch/1.0 (public RSS reader)"})
    with urllib.request.urlopen(req,timeout=25) as r: return r.read()
def clean(s): return re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",s or ""))).strip()[:500]
def hn():
    since=int((NOW-datetime.timedelta(days=2)).timestamp())
    u="https://hn.algolia.com/api/v1/search_by_date?tags=ask_hn&numericFilters=created_at_i%3E"+str(since)+"&hitsPerPage=35"
    j=json.loads(get(u)); out=[]
    for x in j.get("hits",[]):
        title=clean(x.get("title"))
        if not title: continue
        out.append(dict(category=0,title=title,summary=clean(x.get("story_text")) or "公开求助或讨论标题；是否代表普遍痛点尚待核验。",source="Hacker News / Ask HN",region="美国",date=x.get("created_at","")[:10],url="https://news.ycombinator.com/item?id="+str(x["objectID"])))
    return out
def rss(name,url,region,category):
    x=ET.fromstring(get(url)); out=[]
    for e in x.findall(".//item")[:20]:
        title=clean(e.findtext("title")); link=e.findtext("link","")
        if title and link.startswith(("https://","http://")):
            out.append(dict(category=category,title=title,summary=clean(e.findtext("description")) or "公开来源动态，点击原文核验。",source=name,region=region,date=clean(e.findtext("pubDate"))[:40],url=link))
    for e in x.findall("{http://www.w3.org/2005/Atom}entry")[:20]:
        ns="{http://www.w3.org/2005/Atom}"; title=clean(e.findtext(ns+"title")); l=e.find(ns+"link"); link=l.get("href","") if l is not None else ""
        if title and link.startswith(("https://","http://")):
            out.append(dict(category=category,title=title,summary=clean(e.findtext(ns+"summary") or e.findtext(ns+"content")) or "公开讨论，需核验其代表性。",source=name,region=region,date=(e.findtext(ns+"published") or e.findtext(ns+"updated") or "")[:10],url=link))
    return out
jobs={"HN求助":hn,"V2EX":lambda:rss("V2EX","https://www.v2ex.com/index.xml","中国",1),"少数派":lambda:rss("少数派","https://sspai.com/feed","中国",1),"HN新项目":lambda:rss("Hacker News","https://news.ycombinator.com/showrss","美国",1)}
items=[]; status={}
with ThreadPoolExecutor(max_workers=4) as pool:
    futures={n:pool.submit(f) for n,f in jobs.items()}
    for name,f in futures.items():
        try:
            rows=f.result();items.extend(rows);status[name]={"ok":True,"count":len(rows)}
        except Exception as e: status[name]={"ok":False,"error":str(e)[:180]}
seen=set();items=[x for x in items if not (x["url"] in seen or seen.add(x["url"]))]
if not items:
    raise SystemExit("No source returned usable items; previous snapshot preserved.")
ROOT.mkdir(exist_ok=True)
payload={"generated":NOW.isoformat(),"items":items,"sources":status,"note":"公开线索；未经需求调查或商业验证。"}
(ROOT/"opportunity-daily.json").write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(status,ensure_ascii=False))
