#!/usr/bin/env python3
"""Register Ling Studio webhook on every repository owned by the authenticated user.
Run only after the runtime endpoint is deployed and publicly reachable over HTTPS.
Requires GH_TOKEN with repo administration permission, WEBHOOK_URL, WEBHOOK_SECRET.
"""
import json, os, sys, urllib.request, urllib.error

TOKEN=os.getenv("GH_TOKEN","")
URL=os.getenv("WEBHOOK_URL","")
SECRET=os.getenv("WEBHOOK_SECRET","")
API="https://api.github.com"

def api(path,method="GET",body=None):
    headers={"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",
             "Authorization":"Bearer "+TOKEN,"User-Agent":"LingStudio-Webhook-Installer"}
    data=json.dumps(body).encode() if body is not None else None
    if data: headers["Content-Type"]="application/json"
    req=urllib.request.Request(API+path,data=data,headers=headers,method=method)
    with urllib.request.urlopen(req,timeout=30) as r:
        raw=r.read()
        return json.loads(raw) if raw else {}

def main():
    if not all([TOKEN,URL,SECRET]):
        sys.exit("Set GH_TOKEN, WEBHOOK_URL and WEBHOOK_SECRET. No changes made.")
    if not URL.startswith("https://"):
        sys.exit("WEBHOOK_URL must use HTTPS. No changes made.")
    repos=[]; page=1
    while True:
        batch=api(f"/user/repos?per_page=100&affiliation=owner&page={page}&sort=pushed")
        repos.extend(batch)
        if len(batch)<100: break
        page+=1
    installed=[]; skipped=[]; failed=[]
    config={"url":URL,"content_type":"json","secret":SECRET,"insecure_ssl":"0"}
    for repo in repos:
        full=repo["full_name"]
        try:
            hooks=api(f"/repos/{full}/hooks")
            exists=any((h.get("config") or {}).get("url")==URL and h.get("active") for h in hooks)
            if exists:
                skipped.append(full); continue
            api(f"/repos/{full}/hooks","POST",{"name":"web","active":True,
                "events":["push","pull_request","workflow_run"],"config":config})
            installed.append(full)
            print("INSTALLED",full,flush=True)
        except Exception as e:
            failed.append({"repo":full,"error":str(e)[:300]})
            print("FAILED",full,str(e)[:300],flush=True)
    print(json.dumps({"total":len(repos),"installed":installed,"already_configured":skipped,"failed":failed},ensure_ascii=False,indent=2))
    if failed: sys.exit(2)

if __name__=="__main__": main()
