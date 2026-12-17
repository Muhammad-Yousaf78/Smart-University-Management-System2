// Demo / self-test for the data structures used by the web app.
// Run with:  node demo/demo_structures.js
const DS = require("../frontend/structures.js");
const assert = require("assert");

const data = [
  { id: 101, name: "Ayesha Khan", marks: 88.5 }, { id: 105, name: "Bilal Ahmed", marks: 72 },
  { id: 103, name: "Hira Malik", marks: 95 },   { id: 110, name: "Usman Tariq", marks: 64.5 },
  { id: 102, name: "Zainab Ali", marks: 81 },
];
const ids = a => a.map(s => s.id);
let passed = 0; const ok = (name, fn) => { fn(); console.log("  ✔", name); passed++; };
console.log("Smart University Management System - structure demo\n");

const sl = new DS.SinglyLinkedList(), dl = new DS.DoublyLinkedList(), cl = new DS.CircularLinkedList();
const bst = new DS.BST(), heap = new DS.MaxHeap(), st = new DS.Stack(), q = new DS.Queue();
data.forEach(s => { sl.add(s); dl.add(s); cl.add(s); bst.insert(s); heap.push(s); st.push("Added student: " + s.name); q.enqueue(s.id); });

ok("singly linked list keeps insertion order", () => assert.deepStrictEqual(ids(sl.toArray()), [101, 105, 103, 110, 102]));
ok("doubly linked list forward/backward", () => {
  assert.deepStrictEqual(ids(dl.forward()), [101, 105, 103, 110, 102]);
  assert.deepStrictEqual(ids(dl.backward()), [102, 110, 103, 105, 101]);
});
ok("circular list wraps to head", () => { assert.strictEqual(cl.tail.next, cl.head); assert.strictEqual(cl.toArray().length, 5); });
ok("BST inorder is ascending", () => assert.deepStrictEqual(ids(bst.inorder()), [101, 102, 103, 105, 110]));
ok("BST rejects duplicate IDs", () => assert.strictEqual(bst.insert({ id: 101, name: "Dup", marks: 1 }), false));
ok("BST search finds / misses", () => {
  assert.strictEqual(bst.search(102).node.data.name, "Zainab Ali");
  assert.strictEqual(bst.search(555).node, null);
});
ok("stack is LIFO", () => assert.strictEqual(st.pop(), "Added student: Zainab Ali"));
ok("queue is FIFO", () => assert.strictEqual(q.dequeue(), 101));
ok("max-heap top 3 by marks", () => assert.deepStrictEqual(heap.topK(3).map(s => s.marks), [95, 88.5, 81]));
ok("linear search", () => { assert.strictEqual(DS.linearSearch(data, 103).index, 2); assert.strictEqual(DS.linearSearch(data, 999).index, -1); });
ok("binary search does not change original order", () => {
  const sorted = [...data].sort((a, b) => a.id - b.id);
  assert.strictEqual(DS.binarySearch(sorted, 110).index, 4);
  assert.strictEqual(DS.binarySearch(sorted, 999).index, -1);
  assert.deepStrictEqual(ids(data), [101, 105, 103, 110, 102]);
});
ok("bubble sort: highest marks first", () => {
  const { sorted } = DS.bubbleSortSteps(data);
  assert.deepStrictEqual(sorted.map(s => s.marks), [95, 88.5, 81, 72, 64.5]);
});
ok("BFS / DFS on course graph", () => {
  const g = new DS.Graph(5); [[0,1],[0,2],[1,2],[1,3],[2,4],[3,4]].forEach(([a, b]) => g.link(a, b));
  assert.deepStrictEqual(g.bfs(0), [0, 1, 2, 3, 4]);
  assert.deepStrictEqual(g.dfs(0), [0, 1, 2, 4, 3]);
  assert.deepStrictEqual(g.bfs(9), []);
});
console.log(`\nAll ${passed} checks passed.`);
