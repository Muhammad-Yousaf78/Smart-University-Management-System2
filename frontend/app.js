/* Smart University Management System - UI logic.
   Data lives in SQLite (via /api); structures come from structures.js. */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => (Math.round(n * 10) / 10).toString();

const state = { students: [], admissions: [], activity: [], courses: [], links: [] };
let animating = false;

/* ---------- API helper ---------- */
async function api(path, method = "GET", body) {
  const res = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
let toastTimer;
function toast(msg, isErr) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (isErr ? " err" : "");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
async function act(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(typeof okMsg === "function" ? okMsg(r) : okMsg); await refresh(); return r; }
  catch (e) { toast(e.message, true); }
}

/* ---------- Load + render ---------- */
async function refresh() {
  const [students, admissions, activity, graph] = await Promise.all(
    ["/api/students", "/api/admissions", "/api/activity", "/api/courses"].map(p => api(p)));
  Object.assign(state, { students, admissions, activity, courses: graph.courses, links: graph.links });
  renderAll();
}
function renderAll() {
  renderDashboard(); renderStudents(); renderLists(); renderStackQueue(); renderTree(); renderHeap(); renderGraphControls();
  $("#bars").innerHTML = ""; $("#sortInfo").textContent = ""; drawBars(state.students, -1, -1, 0);
}
const emptyMsg = t => `<div class="empty">${t}</div>`;
const nodeHtml = s => `<div class="node"><b>${esc(s.id)}</b><em>${esc(s.name)}</em><small>${fmt(s.marks)} marks</small></div>`;

function renderDashboard() {
  const s = state.students;
  $("#stTotal").textContent = s.length;
  $("#stAvg").textContent = s.length ? fmt(s.reduce((a, x) => a + x.marks, 0) / s.length) : "–";
  const top = s.length ? s.reduce((m, x) => x.marks > m.marks ? x : m) : null;
  $("#stTop").textContent = top ? top.name : "–";
  $("#stQueue").textContent = state.admissions.length;
}
function renderStudents() {
  const body = $("#studentRows");
  if (!state.students.length) { body.innerHTML = `<tr><td colspan="4" class="empty">No students yet. Add one or load the demo data.</td></tr>`; return; }
  body.innerHTML = state.students.map(s => `<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${fmt(s.marks)}</td>
    <td><button class="del" data-del="${esc(s.id)}" title="Delete" aria-label="Delete ${esc(s.name)}">✕</button></td></tr>`).join("");
}
function renderLists() {
  const sl = new DS.SinglyLinkedList(), dl = new DS.DoublyLinkedList(), cl = new DS.CircularLinkedList();
  state.students.forEach(s => { sl.add(s); dl.add(s); cl.add(s); });
  const none = emptyMsg("List is empty.");
  const A = '<span class="arrow">→</span>', B = '<span class="arrow">⇄</span>';
  $("#llSingly").innerHTML = sl.size ? `<span class="tag">HEAD</span>${A}` + sl.toArray().map(s => nodeHtml(s) + A).join("") + `<span class="tag">NULL</span>` : none;
  $("#llDoubly").innerHTML = dl.size ? `<span class="tag">NULL</span>${B}` + dl.forward().map(s => nodeHtml(s) + B).join("") + `<span class="tag">NULL</span>` : none;
  $("#fwd").textContent = dl.size ? dl.forward().map(s => s.id).join(" → ") : "–";
  $("#bwd").textContent = dl.size ? dl.backward().map(s => s.id).join(" → ") : "–";
  $("#llCircular").innerHTML = cl.size ? `<span class="tag">HEAD</span>${A}` + cl.toArray().map(s => nodeHtml(s) + A).join("") + `<span class="tag">↺ back to HEAD</span>` : none;
}
function renderStackQueue() {
  const st = new DS.Stack(); [...state.activity].reverse().forEach(a => st.push(a));
  $("#stackBox").innerHTML = st.size ? st.topFirst().map((a, i) => `<div class="item">${i === 0 ? "▲ TOP · " : ""}${esc(a.message)}<small>${esc(a.created_at)}</small></div>`).join("") : emptyMsg("Activity stack is empty.");
  const q = new DS.Queue(); state.admissions.forEach(a => q.enqueue(a));
  $("#queueBox").innerHTML = q.size ? q.toArray().map((a, i) => `<div class="q">${i === 0 ? "FRONT · " : ""}${esc(a.id)}<small>${esc(a.name)}</small></div>`).join("") : emptyMsg("Admission queue is empty.");
  $("#btnPop").disabled = !st.size; $("#btnDequeue").disabled = !q.size;
}

/* ---------- BST drawing ---------- */
let bst = new DS.BST();
function renderTree(highlight = [], found = null) {
  bst = new DS.BST(); state.students.forEach(s => bst.insert(s));
  const svg = $("#bstSvg");
  if (!bst.root) { svg.setAttribute("viewBox", "0 0 300 60"); svg.innerHTML = `<text x="16" y="34">BST is empty.</text>`; $("#inorderOut").textContent = "–"; return; }
  let idx = 0, maxD = 0; const pos = new Map();
  (function lay(n, d) { if (!n) return; lay(n.left, d + 1); pos.set(n, { x: idx++, d }); maxD = Math.max(maxD, d); lay(n.right, d + 1); })(bst.root, 0);
  const W = Math.max(300, idx * 78 + 40), H = (maxD + 1) * 86 + 30;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.width = W + "px"; svg.style.height = H + "px";
  let edges = "", nodes = "";
  pos.forEach((p, n) => {
    const x = 40 + p.x * 78, y = 40 + p.d * 86;
    [n.left, n.right].forEach(c => { if (c) { const q = pos.get(c); edges += `<line class="edge" x1="${x}" y1="${y}" x2="${40 + q.x * 78}" y2="${40 + q.d * 86}"/>`; } });
  });
  pos.forEach((p, n) => {
    const x = 40 + p.x * 78, y = 40 + p.d * 86, id = n.data.id;
    const cls = id === found ? "found" : highlight.includes(id) ? "hl" : "";
    nodes += `<g class="vn ${cls}"><circle cx="${x}" cy="${y}" r="26"/><text x="${x}" y="${y + 4}" text-anchor="middle">${esc(id)}</text><text class="sub" x="${x}" y="${y + 42}" text-anchor="middle">${esc(n.data.name.split(" ")[0])}</text></g>`;
  });
  svg.innerHTML = edges + nodes;
  $("#inorderOut").textContent = bst.inorder().map(s => s.id).join(", ");
}

/* ---------- Heap ---------- */
function renderHeap() {
  const h = new DS.MaxHeap(); state.students.forEach(s => h.push(s));
  const top = h.topK(3);
  $("#topList").innerHTML = top.length ? top.map(s => `<li>${esc(s.name)} <small class="muted">ID ${esc(s.id)}</small><span>${fmt(s.marks)}</span></li>`).join("") : emptyMsg("No students available.");
  $("#heapArr").innerHTML = h.a.length ? h.a.map((s, i) => `<div><small>[${i}]</small>${fmt(s.marks)}</div>`).join("") : emptyMsg("Heap is empty.");
}

/* ---------- Graph ---------- */
function renderGraphControls() {
  const sel = $("#gStart"), prev = sel.value;
  sel.innerHTML = state.courses.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  if (prev) sel.value = prev;
  drawGraph([]);
}
function drawGraph(visited, current = -1) {
  const n = state.courses.length, cx = 280, cy = 180, R = 135, svg = $("#gSvg");
  const P = i => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
  let out = state.links.map(l => { const [x1, y1] = P(l.a), [x2, y2] = P(l.b); return `<line class="edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
  out += state.courses.map(c => {
    const [x, y] = P(c.id), k = visited.indexOf(c.id), cls = c.id === current ? "found" : k >= 0 ? "hl" : "";
    return `<g class="vn ${cls}"><circle cx="${x}" cy="${y}" r="32"/><text x="${x}" y="${y - 2}" text-anchor="middle">${k >= 0 ? "#" + (k + 1) : ""}</text>
      <text class="sub" x="${x}" y="${y + 52}" text-anchor="middle">${esc(c.name)}</text></g>`;
  }).join("");
  svg.innerHTML = out;
}
async function runTraversal(kind) {
  if (animating || !state.courses.length) return; animating = true;
  const g = new DS.Graph(state.courses.length); state.links.forEach(l => g.link(l.a, l.b));
  const start = +$("#gStart").value, order = kind === "bfs" ? g.bfs(start) : g.dfs(start);
  const name = i => state.courses[i].name; const out = $("#gOut");
  out.className = "result"; out.textContent = "";
  for (let i = 0; i < order.length; i++) {
    drawGraph(order.slice(0, i + 1), order[i]);
    out.textContent = kind.toUpperCase() + ": " + order.slice(0, i + 1).map(name).join(" → ");
    await new Promise(r => setTimeout(r, 650));
  }
  drawGraph(order); out.textContent = kind.toUpperCase() + ": " + order.map(name).join(" → ") + " → END"; out.classList.add("ok");
  animating = false;
}

/* ---------- Search & sort ---------- */
const showRes = (el, ok, html) => { el.className = "result " + (ok ? "ok" : "bad"); el.innerHTML = html; };
function readId(inp, out) {
  const v = inp.value.trim();
  if (!/^-?\d+$/.test(v)) { showRes(out, false, "Please enter a whole-number ID."); return null; }
  return parseInt(v, 10);
}
function doLinear() {
  const out = $("#linOut"), id = readId($("#linId"), out); if (id === null) return;
  const r = DS.linearSearch(state.students, id);
  r.index >= 0 ? showRes(out, true, `Found: ${esc(state.students[r.index].name)} | Marks: ${fmt(state.students[r.index].marks)}<span class="trail">${r.steps} comparison(s), position ${r.index + 1}</span>`)
               : showRes(out, false, `Student not found.<span class="trail">${r.steps} comparison(s)</span>`);
}
function doBinary() {
  const out = $("#binOut"), id = readId($("#binId"), out); if (id === null) return;
  if (!state.students.length) return showRes(out, false, "No students available.");
  const sorted = [...state.students].sort((a, b) => a.id - b.id), r = DS.binarySearch(sorted, id);
  r.index >= 0 ? showRes(out, true, `Found: ${esc(sorted[r.index].name)} | Marks: ${fmt(sorted[r.index].marks)}<span class="trail">${r.steps} step(s). Middle IDs checked: ${r.trail.join(" → ")}</span>`)
               : showRes(out, false, `Student not found.<span class="trail">${r.steps} step(s). Middle IDs checked: ${r.trail.join(" → ")}</span>`);
}
function drawBars(arr, a, b, sortedFrom) {
  const box = $("#bars"); if (!arr.length) { box.innerHTML = emptyMsg("No students to sort."); return; }
  const max = Math.max(...arr.map(s => s.marks), 1);
  box.innerHTML = arr.map((s, i) => `<div class="bar ${i === a || i === b ? "cmp" : ""} ${sortedFrom && i >= sortedFrom ? "done" : ""}" style="height:${Math.max(10, s.marks / max * 100)}%"
    title="${esc(s.name)}: ${fmt(s.marks)}"><span>${fmt(s.marks)}</span><span>${esc(s.name.split(" ")[0])}</span></div>`).join("");
}
async function doSort() {
  if (animating) return; if (state.students.length < 2) return toast("Add at least 2 students to sort.", true);
  animating = true; $("#btnSort").disabled = true;
  const { sorted, frames } = DS.bubbleSortSteps(state.students), delay = Math.max(30, Math.min(400, 3000 / frames.length));
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]; drawBars(f.arr, f.a, f.b, f.sortedFrom); $("#sortInfo").textContent = `Step ${i + 1} of ${frames.length}`;
    await new Promise(r => setTimeout(r, delay));
  }
  drawBars(sorted, -1, -1, 0); $("#bars").querySelectorAll(".bar").forEach(b => b.classList.add("done"));
  $("#sortInfo").textContent = `Sorted in ${frames.length} comparisons (highest to lowest). The stored order is unchanged.`;
  $("#btnSort").disabled = false; animating = false;
}
function doBst() {
  const out = $("#bstOut"), id = readId($("#bstId"), out); if (id === null) return;
  const { node, path } = bst.search(id);
  renderTree(path, node ? id : null);
  node ? showRes(out, true, `Found: ${esc(node.data.name)} | Marks: ${fmt(node.data.marks)}<span class="trail">Path: ${path.join(" → ")}</span>`)
       : showRes(out, false, `Student not found in BST.<span class="trail">Path: ${path.join(" → ") || "(tree is empty)"}</span>`);
}

/* ---------- Events ---------- */
const TITLES = { dashboard: "Dashboard", students: "Students", algos: "Search & Sort", lists: "Linked Lists", stackqueue: "Stack & Queue", tree: "Binary Search Tree", heap: "Heap: Top Students", graph: "Course Graph" };
function show(view) {
  $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
  $$("#nav button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  $("#pageTitle").textContent = TITLES[view]; $("#sidebar").classList.remove("open"); history.replaceState(null, "", "#" + view);
}
$("#nav").addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.view); });
$("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
$$(".addForm").forEach(f => f.addEventListener("submit", async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(f));
  const r = await act(() => api("/api/students", "POST", { id: d.id, name: d.name, marks: d.marks }), `Added ${d.name}`);
  if (r) f.reset();
}));
$("#studentRows").addEventListener("click", e => {
  const b = e.target.closest("[data-del]"); if (!b) return;
  if (confirm("Delete this student?")) act(() => api("/api/students/" + b.dataset.del, "DELETE"), "Student removed");
});
$("#btnDemo").addEventListener("click", () => act(() => api("/api/demo", "POST"), r => r.added ? `Loaded ${r.added} demo students` : "Demo students already exist"));
$("#btnReset").addEventListener("click", () => { if (confirm("Delete ALL students and activity?")) act(() => api("/api/reset", "POST"), "All data cleared"); });
$("#btnLin").addEventListener("click", doLinear); $("#btnBin").addEventListener("click", doBinary);
$("#btnSort").addEventListener("click", doSort); $("#btnBst").addEventListener("click", doBst);
[["#linId", doLinear], ["#binId", doBinary], ["#bstId", doBst]].forEach(([s, fn]) => $(s).addEventListener("keydown", e => e.key === "Enter" && fn()));
$("#btnPop").addEventListener("click", () => act(() => api("/api/activity/undo", "POST"), r => "Popped: " + r.popped));
$("#btnDequeue").addEventListener("click", () => act(() => api("/api/admissions/serve", "POST"), r => `Admission processed: ${r.served.name}`));
$("#btnBfs").addEventListener("click", () => runTraversal("bfs")); $("#btnDfs").addEventListener("click", () => runTraversal("dfs"));

refresh().then(() => { const v = location.hash.slice(1); if (TITLES[v]) show(v); }).catch(e => toast("Cannot reach server: " + e.message, true));
