-- Smart University Management System: SQLite schema
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS students (
    id         INTEGER PRIMARY KEY,                 -- student ID (unique)
    name       TEXT    NOT NULL CHECK (length(trim(name)) > 0),
    marks      REAL    NOT NULL CHECK (marks BETWEEN 0 AND 100),
    ord        INTEGER NOT NULL,                    -- insertion order (id is the rowid, so it cannot be used)
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Admission queue (FIFO): lowest seq is served first
CREATE TABLE IF NOT EXISTS admissions (
    seq        INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE
);

-- Activity log (LIFO view): highest id is the latest
CREATE TABLE IF NOT EXISTS activity (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    message    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Course graph
CREATE TABLE IF NOT EXISTS courses (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS course_links (
    a INTEGER NOT NULL REFERENCES courses(id),
    b INTEGER NOT NULL REFERENCES courses(id),
    PRIMARY KEY (a, b),
    CHECK (a < b)                                   -- undirected edge stored once
);
