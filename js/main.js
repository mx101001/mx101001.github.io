const ROUTES = {
  home: {
    index: "00",
    title: "Dario Mongardini — software developer",
    description: "Dario Mongardini (mx101001) is a software developer building small systems, web interfaces and experiments in Python, C, TypeScript, PHP and Java."
  },
  projects: {
    index: "01",
    title: "Projects — Dario Mongardini",
    description: "Six selected builds by Dario Mongardini: a Python backtester, an obfuscated C Game of Life entry, an MCP file server, a PHP task API, a Java race and a PowerShell network switch."
  },
  lab: {
    index: "02",
    title: "Lab — Dario Mongardini",
    description: "Two small canvas experiments by Dario Mongardini: Conway's Game of Life and an interactive flow field."
  },
  featured: {
    index: "03",
    title: "Featured — Dario Mongardini",
    description: "Interactive preview of ma-backtester, a moving-average crossover backtester with costs and walk-forward validation."
  },
  timeline: {
    index: "04",
    title: "Timeline — Dario Mongardini",
    description: "Milestones, releases and experiments from the public repositories of Dario Mongardini."
  },
  notes: {
    index: "05",
    title: "Notes — Dario Mongardini",
    description: "Short working notes by Dario Mongardini on backtesting, obfuscated C and typed tools."
  },
  contact: {
    index: "06",
    title: "Contact — Dario Mongardini",
    description: "Get in touch with Dario Mongardini by email or GitHub."
  }
};

const EMAIL = "dario.mongardini@gmail.com";
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const pad = (value, length = 2) => String(value).padStart(length, "0");

const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

const esc = (value = "") => String(value).replace(/[&<>"']/g, (character) => ESCAPES[character]);

const safeUrl = (value = "") => {
  const url = String(value).trim();
  return /^(https?:\/\/|mailto:|#|assets\/|data\/)/i.test(url) ? url : "#";
};

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const state = { projects: [], timeline: [], notes: [] };
let currentRoute = null;

const modal = $("#detail-modal");
const modalContent = $("#modal-content");
const modalKicker = $("#modal-kicker");
const modalClose = $("#modal-close");
let modalTrigger = null;

function openDialog({ kicker, html, trigger }) {
  modalTrigger = trigger || null;
  modalKicker.textContent = kicker;
  modalContent.innerHTML = html;
  if (typeof modal.showModal === "function") {
    modal.showModal();
  } else {
    modal.setAttribute("open", "");
  }
}

function closeDialog() {
  if (modal.open) {
    modal.close();
  }
}

modalClose.addEventListener("click", closeDialog);

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    closeDialog();
  }
  const link = event.target.closest("a");
  if (link && (link.getAttribute("href") || "").startsWith("#")) {
    closeDialog();
  }
});

modal.addEventListener("close", () => {
  modalContent.innerHTML = "";
  const trigger = modalTrigger;
  modalTrigger = null;
  if (trigger && document.contains(trigger) && trigger.offsetParent !== null) {
    trigger.focus({ preventScroll: true });
  }
});

function projectCard(project) {
  const tags = project.tags.map((tag) => `<li>${esc(tag)}</li>`).join("");
  const external = project.external ? ' target="_blank" rel="noopener"' : "";
  const arrow = '<span aria-hidden="true">↗</span>';
  return `
    <article class="project-card" data-project-card="${esc(project.id)}">
      <div class="project-media">
        <img src="${esc(safeUrl(project.thumb))}" alt="${esc(project.thumb_alt)}" width="800" height="500" loading="lazy" decoding="async">
      </div>
      <div class="project-body">
        <div class="project-meta">
          <span>${esc(project.index)} / ${esc(project.year)}</span>
          <span>${esc(project.kicker)}</span>
        </div>
        <h3 class="project-title">
          <button type="button" data-project-open="${esc(project.id)}" aria-haspopup="dialog" aria-label="Open details for ${esc(project.title)}">${esc(project.title)}</button>
        </h3>
        <p class="project-summary">${esc(project.summary)}</p>
        <ul class="tags" aria-label="Technologies used in ${esc(project.title)}">${tags}</ul>
        <div class="project-actions">
          <a class="pill pill-solid" href="${esc(safeUrl(project.demo_url))}"${external} aria-label="Open live demo for ${esc(project.title)}">live demo ${arrow}</a>
          <a class="pill" href="${esc(safeUrl(project.repo_url))}" target="_blank" rel="noopener" aria-label="Open repository for ${esc(project.title)} on GitHub">repo ${arrow}</a>
        </div>
      </div>
    </article>
  `;
}

function renderProjects(projects) {
  if (!Array.isArray(projects)) {
    throw new Error("projects.json must contain an array");
  }
  state.projects = projects;
  const grid = $("#projects-grid");
  grid.innerHTML = projects.length
    ? projects.map(projectCard).join("")
    : '<p class="load-error">No projects published yet. Check back soon.</p>';
  grid.setAttribute("aria-busy", "false");
}

function renderTimeline(items) {
  if (!Array.isArray(items)) {
    throw new Error("timeline.json must contain an array");
  }
  state.timeline = items;
  const list = $("#timeline-list");
  list.innerHTML = items.length
    ? items.map((item) => `
      <article class="timeline-row">
        <time class="timeline-date" datetime="${esc(item.sort)}">${esc(item.date)}</time>
        <h3 class="timeline-place">${esc(item.place)}</h3>
        <p class="timeline-role">${esc(item.role)}</p>
        <div class="timeline-actions">
          <button type="button" class="pill" data-timeline-open="${esc(item.id)}" aria-haspopup="dialog" aria-label="Open details for ${esc(item.role)}">details</button>
          <a class="pill pill-solid" href="${esc(safeUrl(item.url))}" target="_blank" rel="noopener" aria-label="Open ${esc(item.link_label)} for ${esc(item.role)}">link <span aria-hidden="true">↗</span></a>
        </div>
      </article>
    `).join("")
    : '<p class="load-error">No timeline entries yet.</p>';
  list.setAttribute("aria-busy", "false");
}

function renderNotes(items) {
  if (!Array.isArray(items)) {
    throw new Error("notes.json must contain an array");
  }
  state.notes = items;
  const list = $("#notes-list");
  list.innerHTML = items.length
    ? items.map((note, index) => `
      <article class="note-row">
        <div class="note-meta">
          <time>${esc(note.date)}</time>
          <span>note ${pad(index + 1)}</span>
        </div>
        <div class="note-main">
          <h3>
            <button class="note-title" type="button" data-note-open="${esc(note.id)}" aria-haspopup="dialog">${esc(note.title)}</button>
          </h3>
          <p class="note-excerpt">${esc(note.excerpt)}</p>
        </div>
        <span class="note-arrow" aria-hidden="true">↗</span>
      </article>
    `).join("")
    : '<p class="load-error">No notes yet.</p>';
  list.setAttribute("aria-busy", "false");
}

function openProject(id, trigger) {
  const project = state.projects.find((item) => item.id === id);
  if (!project) return;
  const external = project.external ? ' target="_blank" rel="noopener"' : "";
  const tags = project.tags.map((tag) => `<li>${esc(tag)}</li>`).join("");
  const details = project.details.map((detail, index) => `
    <li><span class="modal-detail-num">${pad(index + 1)}</span><span>${esc(detail)}</span></li>
  `).join("");
  openDialog({
    kicker: `${project.index} / ${project.kicker} / ${project.year}`,
    trigger,
    html: `
      <img class="modal-media" src="${esc(safeUrl(project.thumb))}" alt="${esc(project.thumb_alt)}" width="800" height="500">
      <p class="modal-kicker">${esc(project.kicker)} / ${esc(project.year)}</p>
      <h2 class="modal-title" id="modal-title">${esc(project.title)}</h2>
      <p class="modal-desc">${esc(project.description)}</p>
      <ul class="modal-details">${details}</ul>
      <ul class="tags" aria-label="Technologies used in ${esc(project.title)}">${tags}</ul>
      <div class="modal-actions">
        <a class="pill pill-solid" href="${esc(safeUrl(project.demo_url))}"${external}>live demo <span aria-hidden="true">↗</span></a>
        <a class="pill" href="${esc(safeUrl(project.repo_url))}" target="_blank" rel="noopener">repo <span aria-hidden="true">↗</span></a>
      </div>
    `
  });
}

function openTimeline(id, trigger) {
  const item = state.timeline.find((entry) => entry.id === id);
  if (!item) return;
  const paragraphs = item.details.map((detail) => `<p>${esc(detail)}</p>`).join("");
  openDialog({
    kicker: `${item.date} / ${item.place}`,
    trigger,
    html: `
      <p class="modal-kicker">${esc(item.date)} / ${esc(item.place)}</p>
      <h2 class="modal-title" id="modal-title">${esc(item.role)}</h2>
      <p class="modal-desc">${esc(item.summary)}</p>
      <div class="modal-body">${paragraphs}</div>
      <div class="modal-actions">
        <a class="pill pill-solid" href="${esc(safeUrl(item.url))}" target="_blank" rel="noopener">${esc(item.link_label)} <span aria-hidden="true">↗</span></a>
      </div>
    `
  });
}

function openNote(id, trigger) {
  const note = state.notes.find((entry) => entry.id === id);
  if (!note) return;
  const paragraphs = note.body.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("");
  openDialog({
    kicker: `note / ${note.date}`,
    trigger,
    html: `
      <p class="modal-kicker">note / ${esc(note.date)}</p>
      <h2 class="modal-title" id="modal-title">${esc(note.title)}</h2>
      <div class="modal-body"><p>${esc(note.excerpt)}</p>${paragraphs}</div>
      <div class="modal-actions">
        <a class="pill pill-solid" href="${esc(safeUrl(note.link))}" target="_blank" rel="noopener">${esc(note.link_label)} <span aria-hidden="true">↗</span></a>
      </div>
    `
  });
}

function initLists() {
  const projectsGrid = $("#projects-grid");
  projectsGrid.addEventListener("click", (event) => {
    const openControl = event.target.closest("[data-project-open]");
    if (openControl) {
      openProject(openControl.dataset.projectOpen, openControl);
      return;
    }
    if (event.target.closest("a, button")) return;
    const card = event.target.closest("[data-project-card]");
    if (!card) return;
    const trigger = card.querySelector("[data-project-open]") || card;
    openProject(card.dataset.projectCard, trigger);
  });

  const timelineList = $("#timeline-list");
  timelineList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-timeline-open]");
    if (button) {
      openTimeline(button.dataset.timelineOpen, button);
    }
  });

  const notesList = $("#notes-list");
  notesList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-note-open]");
    if (button) {
      openNote(button.dataset.noteOpen, button);
    }
  });
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json();
}

async function loadSection({ key, url, containerId, render, label }) {
  try {
    const data = await fetchJson(url);
    render(data);
  } catch (error) {
    const container = $(`#${containerId}`);
    const errorElement = $(`#${key}-error`);
    if (container) container.setAttribute("aria-busy", "false");
    if (errorElement) {
      errorElement.hidden = false;
      errorElement.textContent = `Could not load ${label} (${url}). If you are running locally, serve the folder over HTTP instead of opening the file directly.`;
    }
    console.error(`Failed to load ${url}`, error);
  }
}

function loadAllData() {
  loadSection({ key: "projects", url: "data/projects.json", containerId: "projects-grid", render: renderProjects, label: "projects" });
  loadSection({ key: "timeline", url: "data/timeline.json", containerId: "timeline-list", render: renderTimeline, label: "timeline" });
  loadSection({ key: "notes", url: "data/notes.json", containerId: "notes-list", render: renderNotes, label: "notes" });
}

function initLife() {
  const canvas = $("#life-canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const COLS = 64;
  const ROWS = 40;
  const CELL = 10;
  const grid = new Uint8Array(COLS * ROWS);
  const next = new Uint8Array(COLS * ROWS);
  const toggleButton = $("#life-toggle");
  const stepButton = $("#life-step");
  const seedButton = $("#life-seed");
  const clearButton = $("#life-clear");
  const statusElement = $("#life-status");
  let announceElement = $("#life-announce");

  if (!announceElement) {
    announceElement = document.createElement("span");
    announceElement.id = "life-announce";
    announceElement.className = "sr-only";
    announceElement.setAttribute("role", "status");
    announceElement.setAttribute("aria-live", "polite");
    statusElement.insertAdjacentElement("afterend", announceElement);
  }

  const GOSPER = [
    [0, 4], [0, 5], [1, 4], [1, 5],
    [10, 4], [10, 5], [10, 6], [11, 7], [12, 7], [13, 8], [14, 8], [15, 8],
    [16, 5], [17, 5], [17, 4], [17, 3], [18, 4], [19, 4], [20, 4],
    [21, 5], [21, 6], [21, 7], [22, 8],
    [24, 4], [25, 4], [25, 5], [25, 6], [26, 4], [26, 5],
    [34, 2], [34, 3], [35, 2], [35, 3]
  ];
  const GLIDER = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]];
  const GLIDER_SPOTS = [[5, 5], [28, 10], [46, 18], [14, 27], [52, 31]];
  let seedIndex = 0;
  let generation = 0;
  let running = false;
  let rafId = 0;
  let lastStep = 0;
  let drawing = false;
  let paintValue = 1;
  let cursor = { x: 31, y: 19 };

  const background = document.createElement("canvas");
  background.width = canvas.width;
  background.height = canvas.height;
  const backgroundContext = background.getContext("2d");
  backgroundContext.fillStyle = "#0b0b0e";
  backgroundContext.fillRect(0, 0, canvas.width, canvas.height);
  backgroundContext.strokeStyle = "rgba(242, 240, 233, 0.035)";
  backgroundContext.lineWidth = 1;
  for (let x = 0; x <= COLS; x += 1) {
    backgroundContext.beginPath();
    backgroundContext.moveTo(x * CELL + 0.5, 0);
    backgroundContext.lineTo(x * CELL + 0.5, canvas.height);
    backgroundContext.stroke();
  }
  for (let y = 0; y <= ROWS; y += 1) {
    backgroundContext.beginPath();
    backgroundContext.moveTo(0, y * CELL + 0.5);
    backgroundContext.lineTo(canvas.width, y * CELL + 0.5);
    backgroundContext.stroke();
  }

  const random = (seed) => {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const indexAt = (x, y) => y * COLS + x;
  const wrapX = (x) => ((x % COLS) + COLS) % COLS;
  const wrapY = (y) => ((y % ROWS) + ROWS) % ROWS;

  function countAlive() {
    let alive = 0;
    for (let index = 0; index < grid.length; index += 1) {
      alive += grid[index];
    }
    return alive;
  }

  function updateStatus() {
    statusElement.textContent = `gen ${pad(generation)} / alive ${pad(countAlive(), 3)}`;
  }

  function announce(message) {
    announceElement.textContent = message;
  }

  function seedGrid(kind) {
    grid.fill(0);
    if (kind === "gosper") {
      GOSPER.forEach(([x, y]) => {
        const gx = x + 4;
        const gy = y + 5;
        if (gx < COLS && gy < ROWS) grid[indexAt(gx, gy)] = 1;
      });
    } else if (kind === "gliders") {
      GLIDER_SPOTS.forEach(([ox, oy]) => {
        GLIDER.forEach(([x, y]) => {
          grid[indexAt(ox + x, oy + y)] = 1;
        });
      });
    } else {
      const nextRandom = random(0x51f15e);
      for (let index = 0; index < grid.length; index += 1) {
        grid[index] = nextRandom() < 0.22 ? 1 : 0;
      }
    }
    generation = 0;
  }

  function draw() {
    context.drawImage(background, 0, 0);
    context.fillStyle = "#5b6cff";
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (grid[indexAt(x, y)]) {
          context.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }
    if (document.activeElement === canvas) {
      context.strokeStyle = "#f2f0e9";
      context.lineWidth = 1.5;
      context.strokeRect(cursor.x * CELL + 1.75, cursor.y * CELL + 1.75, CELL - 3.5, CELL - 3.5);
    }
  }

  function advance() {
    for (let y = 0; y < ROWS; y += 1) {
      const up = wrapY(y - 1) * COLS;
      const down = wrapY(y + 1) * COLS;
      const row = y * COLS;
      for (let x = 0; x < COLS; x += 1) {
        const left = wrapX(x - 1);
        const right = wrapX(x + 1);
        const neighbours =
          grid[up + left] + grid[up + x] + grid[up + right] +
          grid[row + left] + grid[row + right] +
          grid[down + left] + grid[down + x] + grid[down + right];
        const alive = grid[row + x] ? (neighbours === 2 || neighbours === 3) : neighbours === 3;
        next[row + x] = alive ? 1 : 0;
      }
    }
    grid.set(next);
    generation += 1;
    draw();
    updateStatus();
  }

  function setRunning(value, shouldAnnounce = true) {
    running = value;
    if (running) {
      toggleButton.innerHTML = 'pause <span aria-hidden="true">↗</span>';
      toggleButton.setAttribute("aria-pressed", "true");
      lastStep = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
      if (shouldAnnounce) announce("simulation running");
    } else {
      toggleButton.innerHTML = 'run <span aria-hidden="true">↗</span>';
      toggleButton.setAttribute("aria-pressed", "false");
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (shouldAnnounce) announce("simulation paused");
    }
  }

  function frame(now) {
    if (!running) return;
    if (now - lastStep >= 110) {
      lastStep = now;
      advance();
    }
    rafId = requestAnimationFrame(frame);
  }

  function cellFromPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
    return {
      x: Math.min(COLS - 1, Math.max(0, x)),
      y: Math.min(ROWS - 1, Math.max(0, y))
    };
  }

  toggleButton.addEventListener("click", () => setRunning(!running));
  stepButton.addEventListener("click", () => {
    if (running) setRunning(false, false);
    advance();
    announce(`stepped to generation ${generation}`);
  });
  seedButton.addEventListener("click", () => {
    if (running) setRunning(false, false);
    seedIndex = (seedIndex + 1) % 3;
    seedGrid(["gosper", "gliders", "noise"][seedIndex]);
    draw();
    updateStatus();
    announce("new seed loaded");
  });
  clearButton.addEventListener("click", () => {
    if (running) setRunning(false, false);
    grid.fill(0);
    generation = 0;
    draw();
    updateStatus();
    announce("grid cleared");
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const cell = cellFromPointer(event);
    if (running) setRunning(false, false);
    drawing = true;
    paintValue = grid[indexAt(cell.x, cell.y)] ? 0 : 1;
    grid[indexAt(cell.x, cell.y)] = paintValue;
    cursor = cell;
    if (typeof canvas.setPointerCapture === "function") {
      canvas.setPointerCapture(event.pointerId);
    }
    draw();
    updateStatus();
    canvas.focus({ preventScroll: true });
    event.preventDefault();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const cell = cellFromPointer(event);
    if (grid[indexAt(cell.x, cell.y)] !== paintValue) {
      grid[indexAt(cell.x, cell.y)] = paintValue;
      cursor = cell;
      draw();
      updateStatus();
    }
  });

  const endDrawing = () => { drawing = false; };
  canvas.addEventListener("pointerup", endDrawing);
  canvas.addEventListener("pointercancel", endDrawing);
  canvas.addEventListener("lostpointercapture", endDrawing);

  canvas.addEventListener("keydown", (event) => {
    const moves = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0]
    };
    if (moves[event.key]) {
      const [dx, dy] = moves[event.key];
      cursor = {
        x: Math.min(COLS - 1, Math.max(0, cursor.x + dx)),
        y: Math.min(ROWS - 1, Math.max(0, cursor.y + dy))
      };
      draw();
      event.preventDefault();
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      if (running) setRunning(false, false);
      const current = grid[indexAt(cursor.x, cursor.y)];
      grid[indexAt(cursor.x, cursor.y)] = current ? 0 : 1;
      draw();
      updateStatus();
      event.preventDefault();
    }
  });

  canvas.addEventListener("focus", draw);
  canvas.addEventListener("blur", draw);

  window.addEventListener("routechange", (event) => {
    if (event.detail.route !== "lab") {
      if (running) setRunning(false, false);
    } else {
      draw();
    }
  });

  seedGrid("gosper");
  draw();
  updateStatus();
}

function initDrift() {
  const canvas = $("#drift-canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const toggleButton = $("#drift-toggle");
  const resetButton = $("#drift-reset");
  const statusElement = $("#drift-status");
  const visualState = {
    width: 640,
    height: 400,
    dpr: 1,
    particles: [],
    running: false,
    userPaused: motionQuery.matches,
    rafId: 0,
    lastTime: 0,
    time: 0,
    pointer: { x: 0, y: 0, active: false }
  };
  const TAU = Math.PI * 2;

  function setButton(active) {
    toggleButton.innerHTML = active
      ? 'pause <span aria-hidden="true">↗</span>'
      : 'run <span aria-hidden="true">↗</span>';
    toggleButton.setAttribute("aria-pressed", String(active));
  }

  function makeParticle() {
    const x = Math.random();
    const y = Math.random();
    return { x, y, px: x, py: y, accent: Math.random() < 0.22 };
  }

  function seedParticles() {
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const count = mobile ? 170 : 300;
    visualState.particles = Array.from({ length: count }, makeParticle);
  }

  function clearCanvas() {
    if (!visualState.width || !visualState.height) return;
    context.setTransform(visualState.dpr, 0, 0, visualState.dpr, 0, 0);
    context.fillStyle = "#0a0a0d";
    context.fillRect(0, 0, visualState.width, visualState.height);
  }

  function fieldAngle(x, y, time = 0) {
    return Math.sin(y * 6.5 + time * 0.00028) * Math.cos(x * 5.2 - time * 0.00019) * TAU;
  }

  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * dpr);
    const height = Math.round(rect.height * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    visualState.width = rect.width;
    visualState.height = rect.height;
    visualState.dpr = dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!visualState.particles.length) seedParticles();
    return true;
  }

  function drawStill() {
    if (!visualState.width || !visualState.height) return;
    context.setTransform(visualState.dpr, 0, 0, visualState.dpr, 0, 0);
    context.fillStyle = "#0a0a0d";
    context.fillRect(0, 0, visualState.width, visualState.height);
    const rows = 16;
    const cols = 28;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = (col + 0.5) / cols;
        const y = (row + 0.5) / rows;
        const angle = fieldAngle(x, y, 0);
        const length = 0.017;
        context.strokeStyle = (row + col) % 7 === 0
          ? "rgba(91, 108, 255, 0.72)"
          : "rgba(242, 240, 233, 0.3)";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x * visualState.width, y * visualState.height);
        context.lineTo(
          (x + Math.cos(angle) * length) * visualState.width,
          (y + Math.sin(angle) * length) * visualState.height
        );
        context.stroke();
      }
    }
  }

  function driftFrame(now) {
    if (!visualState.running) return;
    const elapsed = visualState.lastTime ? Math.min(34, now - visualState.lastTime) : 16;
    visualState.lastTime = now;
    visualState.time += elapsed;
    const speed = elapsed * 0.0001;
    const width = visualState.width;
    const height = visualState.height;

    context.fillStyle = "rgba(10, 10, 13, 0.11)";
    context.fillRect(0, 0, width, height);

    for (const particle of visualState.particles) {
      const angle = fieldAngle(particle.x, particle.y, visualState.time);
      let vx = Math.cos(angle) * speed * 1.55;
      let vy = Math.sin(angle) * speed * 1.15;

      if (visualState.pointer.active) {
        const dx = particle.x - visualState.pointer.x;
        const dy = particle.y - visualState.pointer.y;
        const distanceSquared = dx * dx + dy * dy;
        const radius = 0.17;
        if (distanceSquared > 0.000001 && distanceSquared < radius * radius) {
          const distance = Math.sqrt(distanceSquared);
          const force = (1 - distance / radius) * speed * 5.4;
          vx += (dx / distance) * force;
          vy += (dy / distance) * force;
        }
      }

      particle.px = particle.x;
      particle.py = particle.y;
      particle.x = (particle.x + vx + 1) % 1;
      particle.y = (particle.y + vy + 1) % 1;

      const jumped = Math.abs(particle.x - particle.px) > 0.5 || Math.abs(particle.y - particle.py) > 0.5;
      if (!jumped) {
        context.strokeStyle = particle.accent
          ? "rgba(91, 108, 255, 0.78)"
          : "rgba(242, 240, 233, 0.5)";
        context.lineWidth = particle.accent ? 1.3 : 1;
        context.beginPath();
        context.moveTo(particle.px * width, particle.py * height);
        context.lineTo(particle.x * width, particle.y * height);
        context.stroke();
      }
    }

    visualState.rafId = requestAnimationFrame(driftFrame);
  }

  function startDrift() {
    if (visualState.running) return;
    if (!fitCanvas()) return;
    visualState.running = true;
    visualState.lastTime = 0;
    setButton(true);
    visualState.rafId = requestAnimationFrame(driftFrame);
  }

  function stopDrift() {
    if (visualState.rafId) cancelAnimationFrame(visualState.rafId);
    visualState.rafId = 0;
    visualState.running = false;
    setButton(false);
  }

  function resetDrift() {
    seedParticles();
    clearCanvas();
    visualState.time = 0;
    if (!visualState.running) {
      drawStill();
    }
    statusElement.textContent = "field scattered";
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height
    };
  }

  toggleButton.addEventListener("click", () => {
    if (visualState.running) {
      visualState.userPaused = true;
      stopDrift();
      drawStill();
      statusElement.textContent = "paused / press run";
    } else {
      visualState.userPaused = false;
      startDrift();
      statusElement.textContent = "pointer bends the field";
    }
  });

  resetButton.addEventListener("click", resetDrift);

  canvas.addEventListener("pointermove", (event) => {
    const position = pointerPosition(event);
    visualState.pointer = { ...position, active: true };
  });
  canvas.addEventListener("pointerdown", (event) => {
    const position = pointerPosition(event);
    visualState.pointer = { ...position, active: true };
  });
  canvas.addEventListener("pointerleave", () => {
    visualState.pointer.active = false;
  });
  canvas.addEventListener("pointercancel", () => {
    visualState.pointer.active = false;
  });
  canvas.addEventListener("pointerup", () => {
    visualState.pointer.active = false;
  });

  window.addEventListener("routechange", (event) => {
    if (event.detail.route === "lab") {
      if (!fitCanvas()) return;
      if (!visualState.userPaused && !motionQuery.matches) {
        startDrift();
        statusElement.textContent = "pointer bends the field";
      } else {
        visualState.running = false;
        setButton(false);
        drawStill();
        statusElement.textContent = motionQuery.matches
          ? "motion reduced / press run"
          : "paused / press run";
      }
    } else {
      stopDrift();
    }
  });

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => {
      if (canvas.getBoundingClientRect().width < 2) return;
      fitCanvas();
      if (!visualState.running) drawStill();
    });
    observer.observe(canvas);
  }

  motionQuery.addEventListener?.("change", (event) => {
    if (event.matches) {
      visualState.userPaused = true;
      stopDrift();
      drawStill();
      statusElement.textContent = "motion reduced / press run";
    }
  });

  setButton(false);
}

function initFeatured() {
  const frame = $("#featured-frame");
  const embed = $("#featured-embed");
  const loader = $("#featured-loader");
  const fallback = $("#featured-fallback");
  const openLink = $(".featured-copy .pill-solid");
  let loaded = false;
  let timeoutId = 0;

  function markLoaded() {
    if (loaded) return;
    loaded = true;
    window.clearTimeout(timeoutId);
    embed.classList.add("is-loaded");
    loader.hidden = true;
    fallback.hidden = true;
  }

  function showFallback() {
    if (loaded) return;
    window.clearTimeout(timeoutId);
    loader.hidden = true;
    fallback.hidden = false;
  }

  frame.addEventListener("load", markLoaded);
  frame.addEventListener("error", showFallback);

  window.addEventListener("routechange", (event) => {
    if (event.detail.route === "featured" && !loaded) {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(showFallback, 6000);
    }
  });

  openLink?.addEventListener("click", () => {
    if (!loaded) markLoaded();
  });
}

function initContact() {
  const copyButton = $("#copy-email");
  const copyStatus = $("#copy-status");
  const form = $("#contact-form");
  const formStatus = $("#form-status");

  copyButton.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || !window.isSecureContext) {
        throw new Error("clipboard unavailable");
      }
      await navigator.clipboard.writeText(EMAIL);
      copyStatus.textContent = "email copied to clipboard.";
    } catch (error) {
      copyStatus.textContent = `copy failed — email: ${EMAIL}`;
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    const subject = `portfolio / ${name}`;
    const body = `${message}\n\n— ${name}\n${email}`;
    formStatus.textContent = "opening your mail app…";
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

function routeFromHash() {
  const id = window.location.hash.replace(/^#/, "");
  return Object.prototype.hasOwnProperty.call(ROUTES, id) ? id : "home";
}

function setRouteMeta(route) {
  const meta = ROUTES[route];
  $("#route-index").textContent = meta.index;
  $("#route-name").textContent = route;
  document.title = meta.title;
  $('meta[name="description"]').setAttribute("content", meta.description);
}

function showRoute(route, { focus = true } = {}) {
  if (!Object.prototype.hasOwnProperty.call(ROUTES, route)) route = "home";
  closeDialog();
  if (currentRoute !== route) {
    $$(".view").forEach((view) => {
      view.hidden = view.dataset.route !== route;
    });
    currentRoute = route;
    setRouteMeta(route);
  }
  window.scrollTo(0, 0);
  window.dispatchEvent(new CustomEvent("routechange", { detail: { route } }));
  if (focus) {
    const heading = $(`#${route} h1, #${route} h2`);
    if (heading) {
      requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }
  }
}

function initRouter() {
  const initial = routeFromHash();
  if (window.location.hash !== `#${initial}`) {
    window.history.replaceState(null, "", `#${initial}`);
  }
  showRoute(initial, { focus: false });
  window.addEventListener("hashchange", () => {
    showRoute(routeFromHash(), { focus: true });
  });
}

initLists();
initLife();
initDrift();
initFeatured();
initContact();
initRouter();
loadAllData();
