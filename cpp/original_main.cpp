#include <iostream>
#include <string>
#include <algorithm>
#include <queue>
#include <stack>
#include <vector>
#include <utility>
using namespace std;

const int MAX_STUDENTS = 100;
const int COURSE_COUNT = 5;

struct Student {
    int id;
    string name;
    float marks;
};

Student students[MAX_STUDENTS];
int totalStudents = 0;

// Singly linked list
struct Node {
    Student data;
    Node* next;
    Node(const Student& s) : data(s), next(nullptr) {}
};
Node* head = nullptr;

void addLinked(const Student& s) {
    Node* n = new Node(s);
    if (!head) { head = n; return; }
    Node* cur = head;
    while (cur->next) cur = cur->next;
    cur->next = n;
}

void displayLinkedList() {
    if (!head) { cout << "Singly linked list is empty.\n"; return; }
    cout << "\n--- Singly Linked List ---\n";
    for (Node* cur = head; cur; cur = cur->next)
        cout << "ID: " << cur->data.id << " | Name: " << cur->data.name
             << " | Marks: " << cur->data.marks << '\n';
}

// Doubly linked list
struct DNode {
    Student data;
    DNode* next;
    DNode* prev;
    DNode(const Student& s) : data(s), next(nullptr), prev(nullptr) {}
};
DNode* dHead = nullptr;

void addDoubly(const Student& s) {
    DNode* n = new DNode(s);
    if (!dHead) { dHead = n; return; }
    DNode* cur = dHead;
    while (cur->next) cur = cur->next;
    cur->next = n;
    n->prev = cur;
}

void displayDoubly() {
    if (!dHead) { cout << "Doubly linked list is empty.\n"; return; }
    DNode* cur = dHead;
    cout << "\nForward traversal:\n";
    while (cur) {
        cout << cur->data.id << " - " << cur->data.name << " - " << cur->data.marks << '\n';
        if (!cur->next) break;
        cur = cur->next;
    }
    cout << "Backward traversal:\n";
    while (cur) {
        cout << cur->data.id << " - " << cur->data.name << " - " << cur->data.marks << '\n';
        cur = cur->prev;
    }
}

// Circular linked list
struct CNode {
    Student data;
    CNode* next;
    CNode(const Student& s) : data(s), next(nullptr) {}
};
CNode* cHead = nullptr;

void addCircular(const Student& s) {
    CNode* n = new CNode(s);
    if (!cHead) { cHead = n; n->next = cHead; return; }
    CNode* cur = cHead;
    while (cur->next != cHead) cur = cur->next;
    cur->next = n;
    n->next = cHead;
}

void displayCircular() {
    if (!cHead) { cout << "Circular linked list is empty.\n"; return; }
    cout << "\n--- Circular Linked List ---\n";
    CNode* cur = cHead;
    do {
        cout << cur->data.id << " - " << cur->data.name << " - " << cur->data.marks << '\n';
        cur = cur->next;
    } while (cur != cHead);
}

// Binary Search Tree
struct TreeNode {
    Student data;
    TreeNode* left;
    TreeNode* right;
    TreeNode(const Student& s) : data(s), left(nullptr), right(nullptr) {}
};
TreeNode* bstRoot = nullptr;

TreeNode* insertBST(TreeNode* root, const Student& s) {
    if (!root) return new TreeNode(s);
    if (s.id < root->data.id) root->left = insertBST(root->left, s);
    else if (s.id > root->data.id) root->right = insertBST(root->right, s);
    return root;
}

void inorder(TreeNode* root) {
    if (!root) return;
    inorder(root->left);
    cout << root->data.id << " - " << root->data.name << " - " << root->data.marks << '\n';
    inorder(root->right);
}

TreeNode* searchBST(TreeNode* root, int id) {
    if (!root || root->data.id == id) return root;
    if (id < root->data.id) return searchBST(root->left, id);
    return searchBST(root->right, id);
}

// Activity stack and admission queue
stack<string> activityStack;
queue<int> admissionQueue;

bool idExists(int id) {
    for (int i = 0; i < totalStudents; i++)
        if (students[i].id == id) return true;
    return false;
}

void addStudent() {
    if (totalStudents >= MAX_STUDENTS) {
        cout << "Student limit reached.\n";
        return;
    }

    Student s;
    cout << "Enter student ID: ";
    if (!(cin >> s.id)) { cin.clear(); cin.ignore(10000, '\n'); cout << "Invalid ID.\n"; return; }
    if (idExists(s.id)) { cout << "This ID already exists.\n"; return; }

    cout << "Enter student name: ";
    getline(cin >> ws, s.name);
    cout << "Enter marks (0-100): ";
    if (!(cin >> s.marks) || s.marks < 0 || s.marks > 100) {
        cin.clear(); cin.ignore(10000, '\n');
        cout << "Invalid marks. Enter a value from 0 to 100.\n";
        return;
    }

    students[totalStudents++] = s;
    addLinked(s);
    addDoubly(s);
    addCircular(s);
    bstRoot = insertBST(bstRoot, s);
    admissionQueue.push(s.id);
    activityStack.push("Added student: " + s.name);
    cout << "Student added successfully.\n";
}

void displayStudents() {
    if (totalStudents == 0) { cout << "No students added yet.\n"; return; }
    cout << "\n--- Student Records ---\n";
    for (int i = 0; i < totalStudents; i++)
        cout << "ID: " << students[i].id << " | Name: " << students[i].name
             << " | Marks: " << students[i].marks << '\n';
}

void linearSearch() {
    int id; cout << "Enter ID to search: "; cin >> id;
    for (int i = 0; i < totalStudents; i++) {
        if (students[i].id == id) {
            cout << "Found: " << students[i].name << " | Marks: " << students[i].marks << '\n';
            return;
        }
    }
    cout << "Student not found.\n";
}

void binarySearch() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    sort(students, students + totalStudents, [](const Student& a, const Student& b) {
        return a.id < b.id;
    });
    int id; cout << "Enter ID to search: "; cin >> id;
    int low = 0, high = totalStudents - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (students[mid].id == id) {
            cout << "Found: " << students[mid].name << " | Marks: " << students[mid].marks << '\n';
            return;
        }
        if (students[mid].id < id) low = mid + 1;
        else high = mid - 1;
    }
    cout << "Student not found.\n";
}

void bubbleSort() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    for (int i = 0; i < totalStudents - 1; i++) {
        for (int j = 0; j < totalStudents - i - 1; j++) {
            if (students[j].marks < students[j + 1].marks)
                swap(students[j], students[j + 1]);
        }
    }
    cout << "Students sorted by marks (highest to lowest).\n";
    displayStudents();
}

void displayStack() {
    if (activityStack.empty()) { cout << "Activity stack is empty.\n"; return; }
    stack<string> temp = activityStack;
    cout << "\nRecent activities (latest first):\n";
    while (!temp.empty()) { cout << temp.top() << '\n'; temp.pop(); }
}

void displayQueue() {
    if (admissionQueue.empty()) { cout << "Admission queue is empty.\n"; return; }
    queue<int> temp = admissionQueue;
    cout << "\nAdmission queue (first in, first out):\n";
    while (!temp.empty()) { cout << temp.front() << '\n'; temp.pop(); }
}

void showTopStudents() {
    if (totalStudents == 0) { cout << "No students available.\n"; return; }
    priority_queue<pair<float, string>> pq;
    for (int i = 0; i < totalStudents; i++)
        pq.push({students[i].marks, students[i].name});
    cout << "\nTop students by marks:\n";
    int count = 0;
    while (!pq.empty() && count < 3) {
        cout << pq.top().second << " - " << pq.top().first << '\n';
        pq.pop(); count++;
    }
}

// Course graph (undirected adjacency matrix)
string courses[COURSE_COUNT] = {"Programming", "DSA", "Database", "Operating Systems", "AI"};
int graph[COURSE_COUNT][COURSE_COUNT] = {
    {0, 1, 1, 0, 0},
    {1, 0, 1, 1, 0},
    {1, 1, 0, 0, 1},
    {0, 1, 0, 0, 1},
    {0, 0, 1, 1, 0}
};

void BFS(int start) {
    if (start < 0 || start >= COURSE_COUNT) { cout << "Invalid starting course.\n"; return; }
    bool visited[COURSE_COUNT] = {};
    queue<int> q;
    visited[start] = true; q.push(start);
    cout << "BFS: ";
    while (!q.empty()) {
        int v = q.front(); q.pop();
        cout << courses[v] << " -> ";
        for (int i = 0; i < COURSE_COUNT; i++) {
            if (graph[v][i] && !visited[i]) { visited[i] = true; q.push(i); }
        }
    }
    cout << "END\n";
}

void DFSUtil(int v, bool visited[]) {
    visited[v] = true;
    cout << courses[v] << " -> ";
    for (int i = 0; i < COURSE_COUNT; i++)
        if (graph[v][i] && !visited[i]) DFSUtil(i, visited);
}

void DFS(int start) {
    if (start < 0 || start >= COURSE_COUNT) { cout << "Invalid starting course.\n"; return; }
    bool visited[COURSE_COUNT] = {};
    cout << "DFS: ";
    DFSUtil(start, visited);
    cout << "END\n";
}

int main() {
    int choice;
    do {
        cout << "\n========== SMART UNIVERSITY MANAGEMENT SYSTEM =========="
             << "\n1. Add Student"
             << "\n2. Display All Students"
             << "\n3. Linear Search"
             << "\n4. Binary Search"
             << "\n5. Bubble Sort by Marks"
             << "\n6. Display Singly Linked List"
             << "\n7. Display Doubly Linked List (Forward/Backward)"
             << "\n8. Display Circular Linked List"
             << "\n9. Display Activity Stack"
             << "\n10. Display Admission Queue"
             << "\n11. Display BST (Inorder)"
             << "\n12. Search in BST"
             << "\n13. Show Top 3 Students (Heap)"
             << "\n14. BFS Course Traversal"
             << "\n15. DFS Course Traversal"
             << "\n0. Exit"
             << "\nEnter your choice: ";

        if (!(cin >> choice)) {
            cin.clear(); cin.ignore(10000, '\n');
            cout << "Please enter a valid number.\n";
            continue;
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
            case 11:
                if (!bstRoot) cout << "BST is empty.\n";
                else { cout << "BST Inorder (IDs in ascending order):\n"; inorder(bstRoot); }
                break;
            case 12: {
                int id; cout << "Enter ID to search in BST: "; cin >> id;
                TreeNode* result = searchBST(bstRoot, id);
                if (result) cout << "Found: " << result->data.name << " | Marks: " << result->data.marks << '\n';
                else cout << "Student not found in BST.\n";
                break;
            }
            case 13: showTopStudents(); break;
            case 14: BFS(0); break;
            case 15: DFS(0); break;
            case 0: cout << "Thank you for using Smart University Management System.\n"; break;
            default: cout << "Invalid choice. Please try again.\n";
        }
    } while (choice != 0);

    return 0;
}
