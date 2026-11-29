#!/usr/bin/env python3
"""Public global AI watchlist: measured facts, no model-generated numbers."""
import json, os, urllib.request, urllib.parse
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path(__file__).resolve().parent
OUT=ROOT/"global_ai.json"
# Fixed samples, not a market-share estimate. Expand only with an explicit methodology.
REPOS=[
 ("OpenAI","openai/codex"),("Anthropic","anthropics/claude-code"),
 ("Google","google-gemini/gemini-cli"),("DeepSeek","deepseek-ai/DeepSeek-V3"),
 ("Alibaba","QwenLM/Qwen3"),("Hugging Face","huggingface/transformers"),
 ("Agent infrastructure","langchain-ai/langgraph"),("Agent infrastructure","n8n-io/n8n"),
 ("Local inference","ollama/ollama"),("Inference","vllm-project/vllm")]
MODELS=[
 ("DeepSeek","deepseek-ai/DeepSeek-R1"),("Alibaba","Qwen/Qwen3-8B"),
 ("Google","google/gemma-3-4b-it"),("Meta","meta-llama/Llama-3.1-8B-Instruct")]
def get(url, github=False):
    headers={"User-Agent":"ling-studio-public-intel/1","Accept":"application/json"}
    if github and os.getenv("GH_TOKEN"):
        headers["Authorization"]="Bearer "+os.environ["GH_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=15) as r:
        return json.load(r)
def read():
    try:return json.loads(OUT.read_text(encoding="utf-8"))
    except (OSError,ValueError):return {}
def main():
    old=read()
    now=datetime.now(timezone.utc).isoformat()
    previous={r["id"]:r for r in old.get("items",[]) if r.get("status")=="ok"}
    items=[]
    def record(id,group,kind,url,api,fn):
        item={"id":id,"group":group,"kind":kind,"source":url,"observed_at":now}
        try:
            data=get(api,kind=="github")
            metrics=fn(data)
            if any(not isinstance(v,int) or isinstance(v,bool) or v<0 for v in metrics.values()):
                raise ValueError("metric unavailable")
            item.update(status="ok",metrics=metrics)
            before=previous.get(id)
            if before:
                item["previous_at"]=before["observed_at"]
                item["delta"]={k:v-before["metrics"][k] for k,v in metrics.items() if isinstance(before.get("metrics",{}).get(k),int)}
        except Exception:
            item.update(status="unavailable",metrics={})
            if id in previous:item["last_success_at"]=previous[id]["observed_at"]
        items.append(item)
    for group,id in REPOS:
        record(id,group,"github","https://github.com/"+id,"https://api.github.com/repos/"+id,
               lambda x:{"stars":x["stargazers_count"],"forks":x["forks_count"],"open_issues_and_prs":x["open_issues_count"]})
    for group,id in MODELS:
        record(id,group,"huggingface","https://huggingface.co/"+id,"https://huggingface.co/api/models/"+id,
               lambda x:{"downloads_rolling":x["downloads"],"likes":x["likes"]})
    # Keep one sample per UTC day; missing metrics remain absent, not zero.
    day=now[:10]
    history=[h for h in old.get("history",[]) if h.get("day")!=day][-29:]
    history.append({"day":day,"observed_at":now,"metrics":{r["id"]:r["metrics"] for r in items if r["status"]=="ok"}})
    packet={"schema":"ling-studio.global-ai.v1","generated_at":now,"scope":"fixed public sample, not comprehensive global market",
            "coverage":{"ok":sum(r["status"]=="ok" for r in items),"total":len(items)},
            "items":items,"history":history}
    tmp=OUT.with_suffix(".tmp");tmp.write_text(json.dumps(packet,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");tmp.replace(OUT)
    print("Global AI public observations:",packet["coverage"])
if __name__=="__main__":main()
