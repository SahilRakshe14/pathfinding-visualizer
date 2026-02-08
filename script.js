const grid = document.getElementById("grid");

const ROWS = 20;
const COLS = 25;

const START_ROW = 9;
const START_COL = 2;
const END_ROW = 9;
const END_COL = 22;

let speed = 30;
let nodes = [];
let mouseDown = false;
let isRunning = false; // 🔥 FIX FLAG

/* ================= GRID ================= */

function createGrid() {
  grid.innerHTML = "";
  nodes = [];

  for (let r = 0; r < ROWS; r++) {
    let row = [];
    for (let c = 0; c < COLS; c++) {
      const node = document.createElement("div");
      node.classList.add("node");
      node.dataset.row = r;
      node.dataset.col = c;
      node.dataset.wall = "false";

      if (r === START_ROW && c === START_COL) node.classList.add("start");
      if (r === END_ROW && c === END_COL) node.classList.add("end");

      node.addEventListener("mousedown", () => {
        if (isRunning) return;
        mouseDown = true;
        toggleWall(node);
      });

      node.addEventListener("mouseenter", () => {
        if (mouseDown && !isRunning) toggleWall(node);
      });

      grid.appendChild(node);
      row.push(node);
    }
    nodes.push(row);
  }
}

document.body.onmouseup = () => (mouseDown = false);

/* ================= WALL ================= */

function toggleWall(node) {
  if (node.classList.contains("start") || node.classList.contains("end")) return;
  node.classList.toggle("wall");
  node.dataset.wall = node.classList.contains("wall");
}

/* ================= UTILS ================= */

function getNeighbors(node) {
  const r = +node.dataset.row;
  const c = +node.dataset.col;
  const n = [];

  if (r > 0) n.push(nodes[r - 1][c]);
  if (r < ROWS - 1) n.push(nodes[r + 1][c]);
  if (c > 0) n.push(nodes[r][c - 1]);
  if (c < COLS - 1) n.push(nodes[r][c + 1]);

  return n;
}

function clearPath() {
  if (isRunning) return;
  nodes.flat().forEach(n => {
    n.classList.remove(
      "visited-1","visited-2","visited-3",
      "visited-4","visited-5","path"
    );
  });
}

function clearBoard() {
  if (isRunning) return;
  nodes.flat().forEach(n => {
    n.className = "node";
    n.dataset.wall = "false";
  });
  nodes[START_ROW][START_COL].classList.add("start");
  nodes[END_ROW][END_COL].classList.add("end");
}

function setSpeed(v) {
  speed = v;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/* ================= PATH ================= */

function buildPath(prev, end) {
  let path = [];
  let cur = end;
  while (prev.has(cur)) {
    path.unshift(cur);
    cur = prev.get(cur);
  }
  return path;
}

/* ================= ANIMATION ================= */

async function animateLayered(layers, path) {
  isRunning = true;

  for (let i = 0; i < layers.length; i++) {
    for (let node of layers[i]) {
      if (!node.classList.contains("start") &&
          !node.classList.contains("end")) {
        node.classList.add(`visited-${(i % 5) + 1}`);
      }
    }
    await sleep(speed * 2);
  }

  for (let node of path) {
    if (!node.classList.contains("start") &&
        !node.classList.contains("end")) {
      node.classList.add("path");
    }
    await sleep(speed);
  }

  isRunning = false; // 🔥 FIX END
}

/* ================= BFS ================= */

async function bfs() {
  if (isRunning) return;
  clearPath();

  const start = nodes[START_ROW][START_COL];
  const end = nodes[END_ROW][END_COL];

  let q = [start];
  let visited = new Set([start]);
  let prev = new Map();
  let layers = [[start]];

  while (q.length) {
    let size = q.length;
    let layer = [];

    while (size--) {
      let cur = q.shift();
      if (cur === end) break;

      for (let nb of getNeighbors(cur)) {
        if (!visited.has(nb) && nb.dataset.wall === "false") {
          visited.add(nb);
          prev.set(nb, cur);
          q.push(nb);
          layer.push(nb);
        }
      }
    }
    if (layer.length) layers.push(layer);
  }

  const path = buildPath(prev, end);
  await animateLayered(layers, path);
}

/* ================= DFS ================= */

async function dfs() {
  if (isRunning) return;
  clearPath();

  const start = nodes[START_ROW][START_COL];
  const end = nodes[END_ROW][END_COL];

  let stack = [start];
  let visited = new Set([start]);
  let prev = new Map();
  let layers = [];

  while (stack.length) {
    let cur = stack.pop();
    layers.push([cur]);

    if (cur === end) break;

    for (let nb of getNeighbors(cur)) {
      if (!visited.has(nb) && nb.dataset.wall === "false") {
        visited.add(nb);
        prev.set(nb, cur);
        stack.push(nb);
      }
    }
  }

  const path = buildPath(prev, end);
  await animateLayered(layers, path);
}

/* ================= DIJKSTRA ================= */

async function dijkstra() {
  if (isRunning) return;
  clearPath();

  const start = nodes[START_ROW][START_COL];
  const end = nodes[END_ROW][END_COL];

  let dist = new Map();
  let prev = new Map();
  let layers = [];
  let pq = [start];

  nodes.flat().forEach(n => dist.set(n, Infinity));
  dist.set(start, 0);

  while (pq.length) {
    pq.sort((a, b) => dist.get(a) - dist.get(b));
    const cur = pq.shift();

    const d = dist.get(cur);
    if (!layers[d]) layers[d] = [];
    layers[d].push(cur);

    if (cur === end) break;

    for (let nb of getNeighbors(cur)) {
      if (nb.dataset.wall === "true") continue;

      if (dist.get(cur) + 1 < dist.get(nb)) {
        dist.set(nb, dist.get(cur) + 1);
        prev.set(nb, cur);
        pq.push(nb);
      }
    }
  }

  const path = buildPath(prev, end);
  await animateLayered(layers.filter(Boolean), path);
}

/* ================= INIT ================= */

createGrid();
