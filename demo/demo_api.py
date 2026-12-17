"""Demo / smoke test for the backend API + SQLite database.
Starts the server on a temporary database, exercises every endpoint, then cleans up.
Run with:  python demo/demo_api.py
"""
import json, os, subprocess, sys, tempfile, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
BASE = f"http://127.0.0.1:{PORT}"

def call(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

def check(label, cond):
    print(("  PASS  " if cond else "  FAIL  ") + label)
    if not cond:
        raise SystemExit(1)

tmp = tempfile.mkdtemp()
env = dict(os.environ, SUMS_DB=os.path.join(tmp, "test.db"))
srv = subprocess.Popen([sys.executable, os.path.join(ROOT, "backend", "server.py"), str(PORT)],
                       env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try: urllib.request.urlopen(BASE + "/"); break
        except Exception: time.sleep(0.1)
    print("Smart University Management System - API demo\n")
    check("frontend is served", urllib.request.urlopen(BASE + "/").status == 200)
    check("starts empty", call("GET", "/api/students")[1] == [])
    check("course graph seeded", len(call("GET", "/api/courses")[1]["courses"]) == 5)
    check("add student", call("POST", "/api/students", {"id": 1, "name": "Test A", "marks": 90})[0] == 200)
    check("duplicate ID rejected (409)", call("POST", "/api/students", {"id": 1, "name": "X", "marks": 1})[0] == 409)
    check("marks > 100 rejected (400)", call("POST", "/api/students", {"id": 2, "name": "B", "marks": 101})[0] == 400)
    check("empty name rejected (400)", call("POST", "/api/students", {"id": 2, "name": "  ", "marks": 50})[0] == 400)
    check("load demo data", call("POST", "/api/demo")[1]["added"] == 6)
    check("7 students stored", len(call("GET", "/api/students")[1]) == 7)
    check("students keep insertion order (not sorted by ID)", [x["id"] for x in call("GET", "/api/students")[1]] == [1, 105, 102, 108, 101, 103, 110])
    check("admission queue FIFO", call("GET", "/api/admissions")[1][0]["id"] == 1)
    check("serve next admission", call("POST", "/api/admissions/serve")[1]["served"]["id"] == 1)
    check("activity stack newest first", call("GET", "/api/activity")[1][0]["message"].startswith("Admission processed"))
    check("undo pops latest activity", call("POST", "/api/activity/undo")[0] == 200)
    check("delete student", call("DELETE", "/api/students/1")[0] == 200)
    check("delete missing -> 404", call("DELETE", "/api/students/1")[0] == 404)
    check("reset clears data", call("POST", "/api/reset")[0] == 200 and call("GET", "/api/students")[1] == [])
    print("\nAll API checks passed.")
finally:
    srv.terminate()
