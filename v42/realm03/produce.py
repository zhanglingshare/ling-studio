#!/usr/bin/env python3
"""Manual, resumable image-to-video production. Dry run by default."""
import argparse, base64, json, mimetypes, os, pathlib, subprocess, time, urllib.request, urllib.error
ROOT=pathlib.Path(__file__).resolve().parent
API="https://ark.cn-beijing.volces.com/api/v3"
def atomic(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(path.suffix+".tmp")
    tmp.write_bytes(data); tmp.replace(path)
def call(path, data=None):
    headers={"Authorization":"Bearer "+os.environ["ARK_API_KEY"],"Content-Type":"application/json"}
    req=urllib.request.Request(API+path,data=json.dumps(data).encode() if data is not None else None,headers=headers,method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req,timeout=120) as r:
        return json.load(r)
def fetch(url):
    if not url.startswith("https://"): raise ValueError("HTTPS URL required")
    with urllib.request.urlopen(url,timeout=180) as r: return r.read()
def datauri(p):
    mime=mimetypes.guess_type(p.name)[0] or "image/png"
    return "data:"+mime+";base64,"+base64.b64encode(p.read_bytes()).decode()
def probe(p):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(p)],text=True).strip())
def make_image(c,ref,model):
    r=call("/images/generations",{"model":model,"image":datauri(ref),"prompt":c["imagePrompt"],"size":"2K","response_format":"url","watermark":True,"sequential_image_generation":"disabled"})
    return r["data"][0]["url"]
def normalize(src,dst,secs):
    if probe(src)<secs-.15: raise ValueError("generated clip shorter than shot")
    tmp=dst.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(src),"-an","-vf","scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30","-t",str(secs),"-c:v","libx264","-preset","fast","-crf","18","-pix_fmt","yuv420p","-movflags","+faststart",str(tmp)],check=True)
    if probe(tmp)<secs-.15: raise ValueError("normalized clip too short")
    tmp.replace(dst)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--day",default="2026-12-14")
    ap.add_argument("--reference",type=pathlib.Path)
    ap.add_argument("--shot",action="append",default=[])
    ap.add_argument("--max-new",type=int,default=1)
    ap.add_argument("--generate",action="store_true",help="explicitly permit billable API calls")
    ap.add_argument("--frames-only",action="store_true",help="generate keyframes only; inspect before video generation")
    ap.add_argument("--approve-frames",action="store_true",help="operator has checked the selected keyframes")
    ap.add_argument("--resolution",choices=["720p","1080p"],default="720p")
    a=ap.parse_args()
    # 2026-12-20 进化护栏：03 规范已废止图生视频；此脚本仅保留作历史审计，默认拒绝执行。
    if os.environ.get("LING_LEGACY_IMG2VIDEO_APPROVED") != "1":
        print("已废止：03 规范明确禁止图生视频。produce.py 仅历史遗留，默认拒绝执行；不调用任何模型。如确需审计，请先得到凌哥明确授权并显式设置 LING_LEGACY_IMG2VIDEO_APPROVED=1（且只做 dry-run）。")
        return
    import re
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}",a.day): ap.error("invalid date")
    if a.max_new<1: ap.error("max-new must be positive")
    d=json.loads((ROOT/"films"/(a.day+".json")).read_text())
    ref=a.reference or ROOT/d["reference"]
    shots=[c for c in d["chapters"] if c["kind"]=="generated" and (not a.shot or c["id"] in a.shot)]
    for c in shots:
        print(c["id"],c["end"]-c["start"],"READY" if (ROOT/c["asset"]).is_file() else "PENDING")
    if not a.generate:
        print("Dry run. No API calls. Use --generate --frames-only to create frames, then --generate --approve-frames after visual review.")
        return
    required=["ARK_API_KEY","ARK_IMAGE_MODEL"] if a.frames_only else ["ARK_API_KEY","ARK_VIDEO_MODEL"]
    missing=[x for x in required if not os.environ.get(x)]
    if missing: ap.error("missing "+", ".join(missing))
    if a.frames_only and not ref.is_file(): ap.error("missing --reference file")
    if not a.frames_only and not a.approve_frames: ap.error("review keyframes then use --approve-frames")
    made=0
    for c in shots:
        frame=ROOT/c["keyframe"]; dst=ROOT/c["asset"]; secs=c["end"]-c["start"]
        if made>=a.max_new: break
        if a.frames_only:
            if frame.exists(): continue
            url=make_image(c,ref,os.environ["ARK_IMAGE_MODEL"])
            atomic(frame,fetch(url)); made+=1; print("KEYFRAME",frame.name,flush=True);continue
        if dst.exists(): continue
        if not frame.exists(): print("SKIP missing approved frame",c["id"]);continue
        state=dst.with_suffix(".task.json");dst.parent.mkdir(parents=True,exist_ok=True)
        if state.exists():
            task=json.loads(state.read_text())["id"]
        else:
            req={"model":os.environ["ARK_VIDEO_MODEL"],"content":[{"type":"text","text":c["motionPrompt"]},{"type":"image_url","image_url":{"url":datauri(frame)},"role":"first_frame"}],"duration":secs,"ratio":"16:9","resolution":a.resolution,"watermark":True}
            task=call("/contents/generations/tasks",req)["id"]
            atomic(state,json.dumps({"id":task}).encode())
        made+=1
        for _ in range(180):
            info=call("/contents/generations/tasks/"+task)
            status=info["status"]
            if status=="succeeded":
                raw=dst.with_suffix(".raw.mp4");atomic(raw,fetch(info["content"]["video_url"]));normalize(raw,dst,secs);raw.unlink();print("CLIP READY",dst.name,flush=True);break
            if status in ("failed","cancelled","expired"): raise RuntimeError("task "+task+" "+status+"; inspect provider console before removing state")
            time.sleep(10)
        else: raise TimeoutError("task remains pending; rerun to resume "+task)
if __name__=="__main__": main()
