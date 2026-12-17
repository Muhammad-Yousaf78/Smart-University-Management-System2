// Smart University Management System - console version (debugged & improved)
// Build:  g++ -std=c++17 -Wall -Wextra -O2 main.cpp -o main
// Run:    ./main            (or  ./main < ../demo/demo_input.txt)
//
// Fixes compared with the original submission:
//  * Binary search no longer re-sorts the live student array (it uses a sorted copy).
//  * All numeric input is validated (searches, BFS/DFS start, menu).
//  * Linked-list appends are O(1) using tail pointers.
//  * Every node is freed on exit (no memory leaks).
//  * Added: dequeue admission (queue), undo activity (stack), BFS/DFS start choice, student count.
#include <algorithm>
#include <iomanip>
#include <iostream>
#include <limits>
#include <queue>
#include <stack>
#include <string>
#include <vector>
using namespace std;

const int MAX_STUDENTS = 100;
const int COURSE_COUNT = 5;

struct Student { int id; string name; float marks; };

Student students[MAX_STUDENTS];
int totalStudents = 0;

static void printStudent(const Student& s) {
    cout << "ID: " << s.id << " | Name: " << s.name << " | Marks: " << fixed << setprecision(1) << s.marks << '\n';
}

// ---------- input helpers ----------
static void clearLine() { cin.clear(); cin.ignore(numeric_limits<streamsize>::max(), '\n'); }
static bool readInt(const string& prompt, int& out) {
    cout << prompt;
    if (!(cin >> out)) { if (cin.eof()) exit(0); clearLine(); cout << "Invalid number.\n"; return false; }
    return true;
}

// ---------- singly linked list ----------
struct Node { Student data; Node* next; Node(const Student& s) : data(s), next(nullptr) {} };
Node *head = nullptr, *tail = nullptr;
void addLinked(const Student& s) {
    Node* n = new Node(s);
    if (!head) head = tail = n; else { tail->next = n; tail = n; }
}
void displayLinkedList() {
    if (!head) { cout << "Singly linked list is empty.\n"; return; }
    cout << "\n--- Singly Linked List ---\n";
    for (Node* c = head; c; c = c->next) printStudent(c->data);
}

// ---------- doubly linked list ----------
struct DNode { Student data; DNode *next, *prev; DNode(const Student& s) : data(s), next(nullptr), prev(nullptr) {} };
DNode *dHead = nullptr, *dTail = nullptr;
void addDoubly(const Student& s) {
    DNode* n = new DNode(s);
    if (!dHead) dHead = dTail = n; else { n->prev = dTail; dTail->next = n; dTail = n; }
}
void displayDoubly() {
    if (!dHead) { cout << "Doubly linked list is empty.\n"; return; }
    cout << "\nForward traversal:\n";
    for (DNode* c = dHead; c; c = c->next) cout << c->data.id << " - " << c->data.name << " - " << c->data.marks << '\n';
    cout << "Backward traversal:\n";
    for (DNode* c = dTail; c; c = c->prev) cout << c->data.id << " - " << c->data.name << " - " << c->data.marks << '\n';
}

// ---------- circular linked list ----------
struct CNode { Student data; CNode* next; CNode(const Student& s) : data(s), next(nullptr) {} };
CNode *cHead = nullptr, *cTail = nullptr;
void addCircular(const Student& s) {
    CNode* n = new CNode(s);
    if (!cHead) { cHead = cTail = n; n->next = n; return; }
    n->next = cHead; cTail->next = n; cTail = n;
}
void displayCircular() {
    if (!cHead) { cout << "Circular linked list is empty.\n"; return; }
    cout << "\n--- Circular Linked List ---\n";
    CNode* c = cHead;
    do { cout << c->data.id << " - " << c->data.name << " - " << c->data.marks << '\n'; c = c->next; } while (c != cHead);
    cout << "(then back to head: " << cHead->data.id << ")\n";
}

// ---------- binary search tree ----------
struct TreeNode { Student data; TreeNode *left, *right; TreeNode(const Student& s) : data(s), left(nullptr), right(nullptr) {} };
TreeNode* bstRoot = nullptr;
TreeNode* insertBST(TreeNode* r, const Student& s) {
    if (!r) return new TreeNode(s);
    if (s.id < r->data.id) r->left = insertBST(r->left, s);
    else if (s.id > r->data.id) r->right = insertBST(r->right, s);
    return r;
}
void inorder(TreeNode* r) {
    if (!r) return;
    inorder(r->left);
    cout << r->data.id << " - " << r->data.name << " - " << r->data.marks << '\n';
    inorder(r->right);
}
TreeNode* searchBST(TreeNode* r, int id) {
    if (!r || r->data.id == id) return r;
    return id < r->data.id ? searchBST(r->left, id) : searchBST(r->right, id);
}
void freeTree(TreeNode* r) { if (!r) return; freeTree(r->left); freeTree(r->right); delete r; }
void freeLists() {
    while (head) { Node* t = head; head = head->next; delete t; }
    while (dHead) { DNode* t = dHead; dHead = dHead->next; delete t; }
    if (cHead) { cTail->next = nullptr; while (cHead) { CNode* t = cHead; cHead = cHead->next; delete t; } }
    tail = nullptr; dTail = nullptr; cTail = nullptr;
}

// ---------- activity stack & admission queue ----------
stack<string> activityStack;
queue<int> admissionQueue;

bool idExists(int id) {
    for (int i = 0; i < totalStudents; i++) if (students[i].id == id) return true;
    return false;
}

void addStudent() {
    if (totalStudents >= MAX_STUDENTS) { cout << "Student limit reached.\n"; return; }
    Student s;
    if (!readInt("Enter student ID: ", s.id)) return;
    if (s.id <= 0) { cout << "ID must be positive.\n"; clearLine(); return; }
    if (idExists(s.id)) { cout << "This ID already exists.\n"; clearLine(); return; }
    cout << "Enter student name: ";
    getline(cin >> ws, s.name);
    if (s.name.empty()) { cout << "Name cannot be empty.\n"; return; }
    cout << "Enter marks (0-100): ";
    if (!(cin >> s.marks) || s.marks < 0 || s.marks > 100) {
        if (cin.eof()) exit(0);
        clearLine(); cout << "Invalid marks. Enter a value from 0 to 100.\n"; return;
    }
    students[totalStudents++] = s;
    addLinked(s); addDoubly(s); addCircular(s);
    bstRoot = insertBST(bstRoot, s);
    admissionQueue.push(s.id);
    activityStack.push("Added student: " + s.name);
    cout << "Student added successfully.\n";
}

void displayStudents() {
    if (totalStudents == 0) { cout << "No students added yet.\n"; return; }
    cout << "\n--- Student Records (" << totalStudents << ") ---\n";
    for (int i = 0; i < totalStudents; i++) printStudent(students[i]);
}

void linearSearch() {
    int id; if (!readInt("Enter ID to search: ", id)) return;
    for (int i = 0; i < totalStudents; i++)
        if (students[i].id == id) { cout << "Found: " << students[i].name << " | Marks: " << students[i].marks
                                         << " (" << i + 1 << " comparisons)\n"; return; }
    cout << "Student not found (" << totalStudents << " comparisons).\n";
}

void binarySearch() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    vector<Student> sorted(students, students + totalStudents);   // copy: original order stays intact
    sort(sorted.begin(), sorted.end(), [](const Student& a, const Student& b) { return a.id < b.id; });
    int id; if (!readInt("Enter ID to search: ", id)) return;
    int low = 0, high = totalStudents - 1, steps = 0;
    while (low <= high) {
        int mid = low + (high - low) / 2; steps++;
        if (sorted[mid].id == id) { cout << "Found: " << sorted[mid].name << " | Marks: " << sorted[mid].marks
                                         << " (" << steps << " steps)\n"; return; }
        if (sorted[mid].id < id) low = mid + 1; else high = mid - 1;
    }
    cout << "Student not found (" << steps << " steps).\n";
}

void bubbleSort() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    vector<Student> v(students, students + totalStudents);        // sort a copy, keep stored order
    for (int i = 0; i < totalStudents - 1; i++) {
        bool swapped = false;
        for (int j = 0; j < totalStudents - i - 1; j++)
            if (v[j].marks < v[j + 1].marks) { swap(v[j], v[j + 1]); swapped = true; }
        if (!swapped) break;
    }
    cout << "Students sorted by marks (highest to lowest):\n";
    for (const Student& s : v) printStudent(s);
}

void displayStack() {
    if (activityStack.empty()) { cout << "Activity stack is empty.\n"; return; }
    stack<string> t = activityStack;
    cout << "\nRecent activities (latest first):\n";
    while (!t.empty()) { cout << "  " << t.top() << '\n'; t.pop(); }
}
void undoActivity() {
    if (activityStack.empty()) { cout << "Activity stack is empty.\n"; return; }
    cout << "Popped: " << activityStack.top() << '\n'; activityStack.pop();
}
void displayQueue() {
    if (admissionQueue.empty()) { cout << "Admission queue is empty.\n"; return; }
    queue<int> t = admissionQueue;
    cout << "\nAdmission queue (first in, first out):\n";
    while (!t.empty()) { cout << "  " << t.front() << '\n'; t.pop(); }
}
void processAdmission() {
    if (admissionQueue.empty()) { cout << "Admission queue is empty.\n"; return; }
    int id = admissionQueue.front(); admissionQueue.pop();
    for (int i = 0; i < totalStudents; i++)
        if (students[i].id == id) { cout << "Admission processed: " << students[i].name << " (ID " << id << ")\n";
                                    activityStack.push("Admission processed: " + students[i].name); return; }
}

void showTopStudents() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    priority_queue<pair<float, string>> pq;
    for (int i = 0; i < totalStudents; i++) pq.push({students[i].marks, students[i].name});
    cout << "\nTop students by marks:\n";
    for (int c = 0; c < 3 && !pq.empty(); c++) { cout << "  " << pq.top().second << " - " << pq.top().first << '\n'; pq.pop(); }
}

// ---------- course graph ----------
string courses[COURSE_COUNT] = {"Programming", "DSA", "Database", "Operating Systems", "AI"};
int graph[COURSE_COUNT][COURSE_COUNT] = {
    {0, 1, 1, 0, 0}, {1, 0, 1, 1, 0}, {1, 1, 0, 0, 1}, {0, 1, 0, 0, 1}, {0, 0, 1, 1, 0}};

int chooseCourse() {
    cout << "Courses:";
    for (int i = 0; i < COURSE_COUNT; i++) cout << "  " << i << "=" << courses[i];
    int s; if (!readInt("\nStart from (0-4): ", s)) return -1;
    if (s < 0 || s >= COURSE_COUNT) { cout << "Invalid starting course.\n"; return -1; }
    return s;
}
void BFS(int start) {
    bool visited[COURSE_COUNT] = {};
    queue<int> q; visited[start] = true; q.push(start);
    cout << "BFS: ";
    while (!q.empty()) {
        int v = q.front(); q.pop(); cout << courses[v] << " -> ";
        for (int i = 0; i < COURSE_COUNT; i++) if (graph[v][i] && !visited[i]) { visited[i] = true; q.push(i); }
    }
    cout << "END\n";
}
void DFSUtil(int v, bool visited[]) {
    visited[v] = true; cout << courses[v] << " -> ";
    for (int i = 0; i < COURSE_COUNT; i++) if (graph[v][i] && !visited[i]) DFSUtil(i, visited);
}
void DFS(int start) { bool visited[COURSE_COUNT] = {}; cout << "DFS: "; DFSUtil(start, visited); cout << "END\n"; }

int main() {
    int choice;
    do {
        cout << "\n========== SMART UNIVERSITY MANAGEMENT SYSTEM =========="
             << "\n 1. Add Student                    9. Display Activity Stack"
             << "\n 2. Display All Students          10. Display Admission Queue"
             << "\n 3. Linear Search                 11. Display BST (Inorder)"
             << "\n 4. Binary Search                 12. Search in BST"
             << "\n 5. Bubble Sort by Marks          13. Show Top 3 Students (Heap)"
             << "\n 6. Display Singly Linked List    14. BFS Course Traversal"
             << "\n 7. Display Doubly Linked List    15. DFS Course Traversal"
             << "\n 8. Display Circular Linked List  16. Process Next Admission (Dequeue)"
             << "\n17. Undo Last Activity (Pop)       0. Exit"
             << "\nEnter your choice: ";
        if (!(cin >> choice)) {
            if (cin.eof()) break;
            clearLine(); cout << "Please enter a valid number.\n"; choice = -1; continue;
        }
        switch (choice) {
            case 1: addStudent(); break;
            case 2: displayStudents(); break;
            case 3: linearSearch(); break;
            case 4: binarySearch(); break;
            case 5: bubbleSort(); break;
            case 6: displayLinkedList(); break;
            case 7: displayDoubly(); break;
            case 8: displayCircular(); break;
            case 9: displayStack(); break;
            case 10: displayQueue(); break;
            case 11: if (!bstRoot) cout << "BST is empty.\n"; else { cout << "BST Inorder (IDs ascending):\n"; inorder(bstRoot); } break;
            case 12: { int id; if (!readInt("Enter ID to search in BST: ", id)) break;
                       TreeNode* r = searchBST(bstRoot, id);
                       if (r) { cout << "Found: " << r->data.name << " | Marks: " << r->data.marks << '\n'; }
                       else { cout << "Student not found in BST.\n"; }
                       break; }
            case 13: showTopStudents(); break;
            case 14: { int s = chooseCourse(); if (s >= 0) BFS(s); break; }
            case 15: { int s = chooseCourse(); if (s >= 0) DFS(s); break; }
            case 16: processAdmission(); break;
            case 17: undoActivity(); break;
            case 0: cout << "Thank you for using Smart University Management System.\n"; break;
            default: cout << "Invalid choice. Please try again.\n";
        }
    } while (choice != 0);
    freeTree(bstRoot); freeLists();
    return 0;
}
