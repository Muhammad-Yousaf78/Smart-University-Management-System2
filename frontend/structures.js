/* Data structures for the Smart University Management System.
   Pure JavaScript, no DOM: usable in the browser and in Node (see demo/demo_structures.js). */
(function (root) {
  "use strict";

  /* ---------- Singly linked list (with tail pointer: O(1) append) ---------- */
  class SinglyLinkedList {
    constructor() { this.head = null; this.tail = null; this.size = 0; }
    add(data) {
      const n = { data, next: null };
      if (!this.head) this.head = this.tail = n; else { this.tail.next = n; this.tail = n; }
      this.size++;
    }
    toArray() { const out = []; for (let c = this.head; c; c = c.next) out.push(c.data); return out; }
  }

  /* ---------- Doubly linked list ---------- */
  class DoublyLinkedList {
    constructor() { this.head = null; this.tail = null; this.size = 0; }
    add(data) {
      const n = { data, next: null, prev: this.tail };
      if (!this.head) this.head = n; else this.tail.next = n;
      this.tail = n; this.size++;
    }
    forward() { const o = []; for (let c = this.head; c; c = c.next) o.push(c.data); return o; }
    backward() { const o = []; for (let c = this.tail; c; c = c.prev) o.push(c.data); return o; }
  }

  /* ---------- Circular linked list ---------- */
  class CircularLinkedList {
    constructor() { this.head = null; this.tail = null; this.size = 0; }
    add(data) {
      const n = { data, next: null };
      if (!this.head) { this.head = this.tail = n; n.next = n; }
      else { n.next = this.head; this.tail.next = n; this.tail = n; }
      this.size++;
    }
    toArray() {
      const o = []; if (!this.head) return o;
      let c = this.head; do { o.push(c.data); c = c.next; } while (c !== this.head);
      return o;
    }
  }

  /* ---------- Binary search tree (duplicate IDs ignored) ---------- */
  class BST {
    constructor() { this.root = null; this.size = 0; }
    insert(data) {
      const n = { data, left: null, right: null };
      if (!this.root) { this.root = n; this.size++; return true; }
      let c = this.root;
      for (;;) {
        if (data.id === c.data.id) return false;
        const side = data.id < c.data.id ? "left" : "right";
        if (!c[side]) { c[side] = n; this.size++; return true; }
        c = c[side];
      }
    }
    /* returns { node, path } where path lists IDs visited */
    search(id) {
      const path = []; let c = this.root;
      while (c) {
        path.push(c.data.id);
        if (id === c.data.id) return { node: c, path };
        c = id < c.data.id ? c.left : c.right;
      }
      return { node: null, path };
    }
    inorder() {
      const o = [];
      (function walk(n) { if (!n) return; walk(n.left); o.push(n.data); walk(n.right); })(this.root);
      return o;
    }
  }

  /* ---------- Stack (LIFO) & Queue (FIFO) ---------- */
  class Stack {
    constructor() { this.items = []; }
    push(x) { this.items.push(x); }
    pop() { return this.items.pop(); }
    peek() { return this.items[this.items.length - 1]; }
    get size() { return this.items.length; }
    topFirst() { return [...this.items].reverse(); }
  }
  class Queue {
    constructor() { this.items = []; this.h = 0; }
    enqueue(x) { this.items.push(x); }
    dequeue() { return this.h < this.items.length ? this.items[this.h++] : undefined; }
    get size() { return this.items.length - this.h; }
    toArray() { return this.items.slice(this.h); }
  }

  /* ---------- Max-heap (priority queue) keyed by marks ---------- */
  class MaxHeap {
    constructor() { this.a = []; }
    push(x) {
      const a = this.a; a.push(x); let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].marks >= a[i].marks) break;
        [a[p], a[i]] = [a[i], a[p]]; i = p;
      }
    }
    pop() {
      const a = this.a; if (!a.length) return undefined;
      const top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last; let i = 0;
        for (;;) {
          let l = 2 * i + 1, r = l + 1, m = i;
          if (l < a.length && a[l].marks > a[m].marks) m = l;
          if (r < a.length && a[r].marks > a[m].marks) m = r;
          if (m === i) break;
          [a[m], a[i]] = [a[i], a[m]]; i = m;
        }
      }
      return top;
    }
    topK(k) {                      // non-destructive
      const copy = new MaxHeap(); copy.a = this.a.map(x => x);
      const out = []; while (out.length < k && copy.a.length) out.push(copy.pop());
      return out;
    }
  }

  /* ---------- Graph (adjacency list built from edges) ---------- */
  class Graph {
    constructor(n) { this.n = n; this.adj = Array.from({ length: n }, () => []); }
    link(a, b) {
      if (!this.adj[a].includes(b)) this.adj[a].push(b);
      if (!this.adj[b].includes(a)) this.adj[b].push(a);
      this.adj.forEach(l => l.sort((x, y) => x - y));
    }
    bfs(start) {
      if (start < 0 || start >= this.n) return [];
      const seen = new Array(this.n).fill(false), order = [], q = [start]; seen[start] = true;
      while (q.length) {
        const v = q.shift(); order.push(v);
        for (const w of this.adj[v]) if (!seen[w]) { seen[w] = true; q.push(w); }
      }
      return order;
    }
    dfs(start) {
      if (start < 0 || start >= this.n) return [];
      const seen = new Array(this.n).fill(false), order = [];
      const go = v => { seen[v] = true; order.push(v); for (const w of this.adj[v]) if (!seen[w]) go(w); };
      go(start); return order;
    }
  }

  /* ---------- Searching & sorting ---------- */
  function linearSearch(arr, id) {
    for (let i = 0; i < arr.length; i++) if (arr[i].id === id) return { index: i, steps: i + 1 };
    return { index: -1, steps: arr.length };
  }
  function binarySearch(sortedArr, id) {
    let lo = 0, hi = sortedArr.length - 1, steps = 0; const trail = [];
    while (lo <= hi) {
      const mid = lo + ((hi - lo) >> 1); steps++; trail.push(sortedArr[mid].id);
      if (sortedArr[mid].id === id) return { index: mid, steps, trail };
      if (sortedArr[mid].id < id) lo = mid + 1; else hi = mid - 1;
    }
    return { index: -1, steps, trail };
  }
  /* returns snapshots so the UI can animate: {arr, a, b, swapped} */
  function bubbleSortSteps(input) {
    const arr = input.map(x => x), frames = [];
    for (let i = 0; i < arr.length - 1; i++) {
      let swapped = false;
      for (let j = 0; j < arr.length - i - 1; j++) {
        if (arr[j].marks < arr[j + 1].marks) { [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]; swapped = true; }
        frames.push({ arr: arr.map(x => x), a: j, b: j + 1, sortedFrom: arr.length - i });
      }
      if (!swapped) break;
    }
    return { sorted: arr, frames };
  }

  const api = { SinglyLinkedList, DoublyLinkedList, CircularLinkedList, BST, Stack, Queue, MaxHeap, Graph,
                linearSearch, binarySearch, bubbleSortSteps };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DS = api;
})(typeof window !== "undefined" ? window : globalThis);
