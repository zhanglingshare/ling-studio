import os,json,hmac,urllib.request
from opportunity_engine import recommend
def handler(event,context):
    if isinstance(event,(str,bytes)):event=json.loads(event)
    headers={str(k).lower():str(v) for k,v in (event.get("headers") or {}).items()}
    origin="https://zhanglingshare.github.io"
    method=event.get("httpMethod") or event.get("method") or ""
    def response(code,payload):
        return {"statusCode":code,"headers":{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin"},"body":json.dumps(payload,ensure_ascii=False)}
    if method=="OPTIONS":return response(204,{})
    secret=os.getenv("OPPORTUNITY_ACCESS_TOKEN","")
    if not secret or not hmac.compare_digest(headers.get("authorization",""),"Bearer "+secret):return response(401,{"error":"需要工作台口令"})
    if method!="POST":return response(405,{"error":"POST only"})
    try:
        body=event.get("body") or "{}"
        if event.get("isBase64Encoded"):
            import base64
            body=base64.b64decode(body).decode()
        if isinstance(body,str):body=json.loads(body)
        with urllib.request.urlopen("https://zhanglingshare.github.io/ling-studio/v42/opportunity-daily.json",timeout=12) as r: data=json.load(r)
        out=recommend(data["items"],3,body.get("exclude",[]))
        return response(200,out)
    except Exception:
        return response(503,{"error":"推荐服务暂不可用或免费额度已达限制"})
