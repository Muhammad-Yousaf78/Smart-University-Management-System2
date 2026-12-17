# DSA-Project: Smart University Management System

GROUP MEMBERS:
MUHAMMAD YOUSAF
ABUBAKAR SAAD
ABDUL HADI

A Data Structures & Algorithms project. Students, admissions and courses are managed through a
**web front end (HTML + CSS + JavaScript)**, a small **SQLite database**, and a tiny Python backend.
The original **C++ console program** is included too (debugged and extended).

Every student saved in the database is fed into these structures, each visualised in the browser:

| Topic | Where you see it |
|---|---|
| Array, linear search, binary search, bubble sort | Students, Search & Sort (animated sort) |
| Singly / doubly / circular linked list | Linked Lists page |
| Stack (activity log, LIFO) and queue (admissions, FIFO) | Stack & Queue page |
| Binary search tree (search path highlighted, inorder) | BST page |
| Max-heap / priority queue (top 3 students) | Heap page |
| Graph with BFS and DFS (animated) | Course Graph page |

## Project structure
```
cpp/main.cpp               console version (source code)
backend/server.py          Python web server + JSON API (standard library only)
database/schema.sql        SQLite tables
database/seed.sql          course graph data
frontend/index.html        page layout
frontend/style.css         styling (responsive, light/dark mode)
frontend/structures.js     all data structures & algorithms (pure JS)
frontend/app.js            UI logic and API calls
demo/demo_input.txt        scripted input for the C++ program
demo/demo_structures.js    self-test of every data structure (Node.js)
demo/demo_api.py           end-to-end test of API + database
```

## Run the web app
Requires only **Python 3.8+** (nothing to install; SQLite is built in).

```bash
python backend/server.py          # Windows: py backend\server.py
```
Open **http://localhost:8000**, click **Load demo data** on the dashboard, and explore the sidebar.
Use another port with `python backend/server.py 9000`. The database file `database/university.db`
is created automatically on first run.

## Run the C++ console version
```bash
cd cpp
g++ -std=c++17 -Wall -Wextra -O2 main.cpp -o main
./main                              # interactive menu
./main < ../demo/demo_input.txt     # scripted demo
```

## Demo / tests
```bash
python demo/demo_api.py             # 16 checks: database + REST API
node demo/demo_structures.js        # 13 checks: every data structure
cd cpp && ./main < ../demo/demo_input.txt
```

## What was changed from the original C++ project
**Bugs fixed**
- Binary search used to re-sort the live student array, silently changing display order. It now sorts a copy.
- Searches and the BFS/DFS start did not validate input (letters could cause an infinite loop). All input is validated.
- Appending to each linked list walked the whole list (O(n)); tail pointers make it O(1).
- No memory was freed at exit; all nodes are now released (checked with AddressSanitizer).
- Bubble sort permanently reordered the records; it now sorts a copy and stops early when sorted.

**Added**
- Web front end, SQLite database (students, admission queue, activity log, course graph) and REST API.
- Delete student, dequeue an admission, pop (undo) the latest activity, BFS/DFS from any course.
- Database rules: unique IDs, marks 0-100, non-empty name; an explicit insertion-order column
  (in SQLite the primary key is the row id, so ordering by it would silently sort by ID).

## API summary
`GET /api/students` · `POST /api/students` · `DELETE /api/students/<id>` · `GET /api/admissions` ·
`POST /api/admissions/serve` · `GET /api/activity` · `POST /api/activity/undo` · `GET /api/courses` ·
`POST /api/demo` · `POST /api/reset`
