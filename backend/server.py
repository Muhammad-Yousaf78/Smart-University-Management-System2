"""Smart University Management System - backend.

Pure Python standard library (http.server + sqlite3): nothing to install.
Serves the frontend and a small JSON API backed by SQLite.
Run:  python backend/server.py   ->  http://localhost:8000
"""
import json
import mimetypes
import os
import sqlite3
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.environ.get("SUMS_DB", os.path.join(ROOT, "database", "university.db"))
FRONTEND = os.path.join(ROOT, "frontend")


def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init_db():
    con = db()
    for f in ("schema.sql", "seed.sql"):
        with open(os.path.join(ROOT, "database", f), encoding="utf-8") as fh:
            con.executescript(fh.read())
    con.commit()
    con.close()


def rows(sql, args=()):
    con = db()
    try:
        return [dict(r) for r in con.execute(sql, args).fetchall()]
    finally:
        con.close()


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status, self.message = status, message


def add_student(body):
    try:
        sid = int(body.get("id"))
        marks = float(body.get("marks"))
    except (TypeError, ValueError):
        raise ApiError(400, "ID must be a whole number and marks a number.")
    name = str(body.get("name", "")).strip()
    if sid <= 0:
        raise ApiError(400, "ID must be a positive number.")
    if not name:
        raise ApiError(400, "Name is required.")
    if not 0 <= marks <= 100:
        raise ApiError(400, "Marks must be between 0 and 100.")
    con = db()
    try:
        with con:
            con.execute("INSERT INTO students (id, name, marks, ord) "
                        "SELECT ?, ?, ?, COALESCE(MAX(ord), 0) + 1 FROM students", (sid, name, marks))
            con.execute("INSERT INTO admissions (student_id) VALUES (?)", (sid,))
            con.execute("INSERT INTO activity (message) VALUES (?)", (f"Added student: {name}",))
    except sqlite3.IntegrityError:
        raise ApiError(409, "This ID already exists.")
    finally:
        con.close()
    return {"ok": True}


def delete_student(sid):
    con = db()
    try:
        with con:
            row = con.execute("SELECT name FROM students WHERE id=?", (sid,)).fetchone()
            if not row:
                raise ApiError(404, "Student not found.")
            con.execute("DELETE FROM students WHERE id=?", (sid,))
            con.execute("INSERT INTO activity (message) VALUES (?)", (f"Removed student: {row['name']}",))
    finally:
        con.close()
    return {"ok": True}


def serve_next_admission():
    """Dequeue the oldest admission (the FIFO 'dequeue' operation)."""
    con = db()
    try:
        with con:
            r = con.execute(
                "SELECT a.seq, s.id, s.name FROM admissions a JOIN students s ON s.id=a.student_id "
                "ORDER BY a.seq LIMIT 1").fetchone()
            if not r:
                raise ApiError(404, "Admission queue is empty.")
            con.execute("DELETE FROM admissions WHERE seq=?", (r["seq"],))
            con.execute("INSERT INTO activity (message) VALUES (?)", (f"Admission processed: {r['name']}",))
            return {"ok": True, "served": {"id": r["id"], "name": r["name"]}}
    finally:
        con.close()


def undo_last_activity():
    """Pop the latest activity (the LIFO 'pop' operation)."""
    con = db()
    try:
        with con:
            r = con.execute("SELECT id, message FROM activity ORDER BY id DESC LIMIT 1").fetchone()
            if not r:
                raise ApiError(404, "Activity stack is empty.")
            con.execute("DELETE FROM activity WHERE id=?", (r["id"],))
            return {"ok": True, "popped": r["message"]}
    finally:
        con.close()


def load_demo():
    demo = [(105, "Bilal Ahmed", 72), (102, "Zainab Ali", 81), (108, "Omar Farooq", 91),
            (101, "Ayesha Khan", 88.5), (103, "Hira Malik", 95), (110, "Usman Tariq", 64.5)]
    added = 0
    for sid, name, marks in demo:
        try:
            add_student({"id": sid, "name": name, "marks": marks})
            added += 1
        except ApiError:
            pass
    return {"ok": True, "added": added}


def reset_all():
    con = db()
    with con:
        con.execute("DELETE FROM admissions")
        con.execute("DELETE FROM students")
        con.execute("DELETE FROM activity")
    con.close()
    return {"ok": True}


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, ctype="application/json"):
        data = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if not n:
            return {}
        try:
            return json.loads(self.rfile.read(n))
        except json.JSONDecodeError:
            raise ApiError(400, "Invalid JSON.")

    def _api(self, method, path):
        if method == "GET" and path == "/api/students":
            return rows("SELECT id, name, marks FROM students ORDER BY ord")  # insertion order
        if method == "GET" and path == "/api/admissions":
            return rows("SELECT s.id, s.name FROM admissions a JOIN students s ON s.id=a.student_id ORDER BY a.seq")
        if method == "GET" and path == "/api/activity":
            return rows("SELECT id, message, created_at FROM activity ORDER BY id DESC")
        if method == "GET" and path == "/api/courses":
            return {"courses": rows("SELECT id, name FROM courses ORDER BY id"),
                    "links": rows("SELECT a, b FROM course_links")}
        if method == "POST" and path == "/api/students":
            return add_student(self._body())
        if method == "DELETE" and path.startswith("/api/students/"):
            try:
                return delete_student(int(path.rsplit("/", 1)[1]))
            except ValueError:
                raise ApiError(400, "Bad ID.")
        if method == "POST" and path == "/api/admissions/serve":
            return serve_next_admission()
        if method == "POST" and path == "/api/activity/undo":
            return undo_last_activity()
        if method == "POST" and path == "/api/demo":
            return load_demo()
        if method == "POST" and path == "/api/reset":
            return reset_all()
        raise ApiError(404, "Unknown endpoint.")

    def _handle(self, method):
        path = urlparse(self.path).path
        if path.startswith("/api/"):
            try:
                self._send(200, self._api(method, path))
            except ApiError as e:
                self._send(e.status, {"error": e.message})
            except Exception as e:  # keep the server alive
                self._send(500, {"error": f"Server error: {e}"})
            return
        if method != "GET":
            return self._send(405, {"error": "Method not allowed"})
        rel = "index.html" if path in ("/", "") else path.lstrip("/")
        full = os.path.normpath(os.path.join(FRONTEND, rel))
        if not full.startswith(FRONTEND) or not os.path.isfile(full):
            return self._send(404, b"Not found", "text/plain")
        with open(full, "rb") as fh:
            self._send(200, fh.read(), mimetypes.guess_type(full)[0] or "application/octet-stream")

    def do_GET(self): self._handle("GET")
    def do_POST(self): self._handle("POST")
    def do_DELETE(self): self._handle("DELETE")

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))


def main():
    init_db()
    port = int(os.environ.get("PORT", sys.argv[1] if len(sys.argv) > 1 else 8000))
    srv = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print(f"Smart University Management System running at http://localhost:{port}  (Ctrl+C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
