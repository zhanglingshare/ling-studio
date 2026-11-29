#!/usr/bin/env python3
"""Ling Studio event intake API: signed webhook, durable inbox, protected read endpoints."""
import hashlib, hmac, json, os, sqlite3, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DB=os.getenv("LING_DB","ling-runtime.sqlite3")
PORT=int(os.getenv("PORT","8080"))
WEBHOOK_SECRET=os.getenv("GITHUB_WEBHOOK_SECRET","")
READ_TOKEN=os.getenv("LING_READ_TOKEN","")
MAX_BODY=2*1024*1024

def connect():
    db=sqlite3.connect(DB,timeout=30)
    db.row_factory=sqlite3.Row
    db.execute("PRAGMA busy_timeout=30000")
    db.execute("""CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY AUTOINCREMENT, delivery TEXT UNIQUE, event_type TEXT,
      repo TEXT, ref TEXT, before_sha TEXT, after_sha TEXT, payload TEXT,
      received_at INTEGER, status TEXT DEFAULT 'queued', error TEXT)""")
    db.execute("""CREATE TABLE IF NOT EXISTS findings(
      id INTEGER PRIMARY KEY AUTOINCREMENT,event_id INTEGER,model TEXT,
      result TEXT,created_at INTEGER,FOREIGN KEY(event_id) REFERENCES events(id))""")
    db.commit()
    return db

class Handler(BaseHTTPRequestHandler):
    server_version="LingStudio/1.1"
    def send_json(self,code,obj):
        raw=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(raw)))
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(raw)
    def do_GET(self):
        path=urlparse(self.path).path
        if path=="/health":
            return self.send_json(200,{"ok":True,"service":"ling-studio-runtime"})
        if READ_TOKEN and not hmac.compare_digest(self.headers.get("Authorization",""),"Bearer "+READ_TOKEN):
            return self.send_json(401,{"error":"unauthorized"})
        if path=="/events":
            try: limit=max(1,min(int(parse_qs(urlparse(self.path).query).get("limit",["50"])[0]),200))
            except ValueError: return self.send_json(400,{"error":"invalid_limit"})
            with connect() as db:
                rows=db.execute("SELECT id,delivery,event_type,repo,ref,before_sha,after_sha,received_at,status,error FROM events ORDER BY id DESC LIMIT ?",(limit,)).fetchall()
            return self.send_json(200,{"events":[dict(x) for x in rows]})
        if path=="/findings":
            with connect() as db:
                rows=db.execute("SELECT * FROM findings ORDER BY id DESC LIMIT 50").fetchall()
            return self.send_json(200,{"findings":[dict(x) for x in rows]})
        if path=="/stats":
            with connect() as db:
                rows=db.execute("SELECT status,COUNT(*) AS count FROM events GROUP BY status").fetchall()
                agents=db.execute("SELECT agent,status,COUNT(*) AS count FROM agent_runs GROUP BY agent,status").fetchall() if db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='agent_runs'").fetchone() else []
            return self.send_json(200,{"events":{x["status"]:x["count"] for x in rows},"agent_runs":[dict(x) for x in agents]})
        return self.send_json(404,{"error":"not_found"})
    def do_POST(self):
        if urlparse(self.path).path!="/webhooks/github":
            return self.send_json(404,{"error":"not_found"})
        if not WEBHOOK_SECRET:
            return self.send_json(503,{"error":"webhook_secret_not_configured"})
        try: length=int(self.headers.get("Content-Length","0"))
        except ValueError: return self.send_json(400,{"error":"invalid_length"})
        if length<=0 or length>MAX_BODY: return self.send_json(413,{"error":"payload_size_invalid"})
        body=self.rfile.read(length)
        supplied=self.headers.get("X-Hub-Signature-256","")
        expected="sha256="+hmac.new(WEBHOOK_SECRET.encode(),body,hashlib.sha256).hexdigest()
        if not hmac.compare_digest(supplied,expected):
            return self.send_json(401,{"error":"invalid_signature"})
        delivery=self.headers.get("X-GitHub-Delivery","")
        if not delivery: return self.send_json(400,{"error":"missing_delivery_id"})
        event_type=self.headers.get("X-GitHub-Event","unknown")
        try: payload=json.loads(body)
        except Exception: return self.send_json(400,{"error":"invalid_json"})
        repo=(payload.get("repository") or {}).get("full_name","")
        ref=payload.get("ref",""); before=payload.get("before",""); after=payload.get("after","")
        with connect() as db:
            try:
                cur=db.execute("""INSERT INTO events(delivery,event_type,repo,ref,before_sha,after_sha,payload,received_at)
                  VALUES(?,?,?,?,?,?,?,?)""",(delivery,event_type,repo,ref,before,after,json.dumps(payload),int(time.time())))
                db.commit()
                return self.send_json(202,{"accepted":True,"event_id":cur.lastrowid,"status":"queued"})
            except sqlite3.IntegrityError:
                row=db.execute("SELECT id,status FROM events WHERE delivery=?",(delivery,)).fetchone()
                return self.send_json(200,{"accepted":True,"duplicate":True,"event_id":row["id"],"status":row["status"]})
    def log_message(self,fmt,*args):
        print("%s - %s"%(self.log_date_time_string(),fmt%args),flush=True)

if __name__=="__main__":
    connect().close()
    print(f"Ling Studio runtime listening on 0.0.0.0:{PORT}",flush=True)
    ThreadingHTTPServer(("0.0.0.0",PORT),Handler).serve_forever()
