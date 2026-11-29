import hashlib, hmac, json, os, tempfile, threading, unittest, urllib.request, urllib.error
from http.server import ThreadingHTTPServer
from pathlib import Path

class RuntimeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        os.environ["LING_DB"]=str(Path(cls.tmp.name)/"test.sqlite3")
        os.environ["GITHUB_WEBHOOK_SECRET"]="test-secret"
        os.environ["LING_READ_TOKEN"]="read-secret"
        import server
        cls.server_module=server
        server.connect().close()
        cls.http=ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True)
        cls.thread.start()
        cls.base=f"http://127.0.0.1:{cls.http.server_port}"
    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        cls.tmp.cleanup()
    def test_health(self):
        with urllib.request.urlopen(self.base+"/health") as r:
            self.assertEqual(r.status,200)
            self.assertTrue(json.loads(r.read())["ok"])
    def test_signed_webhook_and_duplicate_delivery(self):
        body=json.dumps({"ref":"refs/heads/main","before":"aaa","after":"bbb",
          "repository":{"full_name":"demo/repo"},"commits":[]}).encode()
        sig="sha256="+hmac.new(b"test-secret",body,hashlib.sha256).hexdigest()
        def send():
            req=urllib.request.Request(self.base+"/webhooks/github",data=body,headers={
              "Content-Type":"application/json","X-Hub-Signature-256":sig,
              "X-GitHub-Delivery":"delivery-1","X-GitHub-Event":"push"})
            with urllib.request.urlopen(req) as r: return json.loads(r.read())
        first=send()
        second=send()
        self.assertTrue(first["accepted"])
        self.assertTrue(second["duplicate"])
        req=urllib.request.Request(self.base+"/events",headers={"Authorization":"Bearer read-secret"})
        with urllib.request.urlopen(req) as r:
            rows=json.loads(r.read())["events"]
        self.assertEqual(len([x for x in rows if x["delivery"]=="delivery-1"]),1)
    def test_read_endpoints_require_token(self):
        req=urllib.request.Request(self.base+"/events")
        with self.assertRaises(urllib.error.HTTPError) as err:
            urllib.request.urlopen(req)
        self.assertEqual(err.exception.code,401)
        req=urllib.request.Request(self.base+"/events",headers={"Authorization":"Bearer read-secret"})
        with urllib.request.urlopen(req) as r:
            self.assertEqual(r.status,200)
    def test_invalid_signature_rejected(self):
        req=urllib.request.Request(self.base+"/webhooks/github",data=b'{}',headers={
          "Content-Type":"application/json","X-Hub-Signature-256":"sha256=bad",
          "X-GitHub-Delivery":"bad","X-GitHub-Event":"push"})
        with self.assertRaises(urllib.error.HTTPError) as err:
            urllib.request.urlopen(req)
        self.assertEqual(err.exception.code,401)

if __name__=="__main__":
    unittest.main()
