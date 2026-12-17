/* snake.py — a snake game where the food is my tech stack */
(() => {
  const P = window.PORTFOLIO;
  const { store, toast, sfx, unlock } = window.FX;

  const canvas = document.getElementById("game");
  const g = canvas.getContext("2d");
  const stage = document.getElementById("gameStage");
  const overlay = document.getElementById("gameOverlay");
  const win = document.getElementById("gameWindow");
  const $ = id => document.getElementById(id);
  const scoreEl = $("score"), bestEl = $("best"), lenEl = $("len"), nextEl = $("nextFood");
  const invEl = $("inventory");

  const COLS = 20, ROWS = 20;
  let SIZE = 480, CELL = SIZE / COLS, dpr = 1;

  const ALL_SKILLS = P.skills.flatMap(s => s.items);
  const collected = new Set(store.get("collected", []));

  // food order: Python first, then shuffled remainder (uncollected first)
  function buildQueue() {
    const rest = ALL_SKILLS.filter(s => s !== "Python");
    const fresh = rest.filter(s => !collected.has(s)).sort(() => Math.random() - .5);
    const old = rest.filter(s => collected.has(s)).sort(() => Math.random() - .5);
    return ["Python", ...fresh, ...old];
  }

  let state = "demo"; // demo | play | pause | over
  let snake, dir, queue, food, bug, foodQueue, foodIdx, score, best = store.get("best", 0);
  let stepMs, acc = 0, last = 0, alpha = 0;
  let particles = [], floaters = [];
  let tongue = 0;

  /* ---------- sizing ---------- */
  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    SIZE = Math.max(200, Math.floor(r.width));
    canvas.width = SIZE * dpr; canvas.height = SIZE * dpr;
    CELL = SIZE / COLS;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- setup ---------- */
  function reset(mode) {
    state = mode;
    const y = Math.floor(ROWS / 2);
    snake = [{ x: 6, y }, { x: 5, y }, { x: 4, y }].map(p => ({ ...p, px: p.x, py: p.y }));
    dir = { x: 1, y: 0 };
    queue = [];
    score = 0;
    stepMs = mode === "demo" ? 85 : 130;
    foodQueue = buildQueue(); foodIdx = 0;
    bug = null;
    particles = []; floaters = [];
    placeFood();
    updateHud();
  }

  function free(x, y) {
    return !snake.some(s => s.x === x && s.y === y) && !(food && food.x === x && food.y === y) && !(bug && bug.x === x && bug.y === y);
  }
  function randomFree() {
    for (let i = 0; i < 500; i++) {
      const x = Math.floor(Math.random() * COLS), y = Math.floor(Math.random() * ROWS);
      if (free(x, y)) return { x, y };
    }
    return { x: 0, y: 0 };
  }
  function placeFood() {
    const name = foodQueue[foodIdx % foodQueue.length];
    foodIdx++;
    food = { ...randomFree(), name, label: P.foodLabels[name] || name.slice(0, 2), born: performance.now() };
    nextEl.textContent = name;
  }
  function maybeBug() {
    if (state !== "play" || bug || Math.random() > 0.18) return;
    bug = { ...randomFree(), ttl: 45 };
  }

  /* ---------- HUD ---------- */
  function pop(el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  function updateHud() {
    scoreEl.textContent = score; bestEl.textContent = best; lenEl.textContent = snake.length;
  }
  function renderInventory() {
    invEl.innerHTML = ALL_SKILLS.filter(s => collected.has(s)).map(s => `<span class="inv-item">${s}</span>`).join("");
  }
  renderInventory();

  function collect(name) {
    const isNew = !collected.has(name);
    collected.add(name);
    store.set("collected", [...collected]);
    if (isNew) {
      invEl.insertAdjacentHTML("beforeend", `<span class="inv-item">${name}</span>`);
      invEl.parentElement.scrollLeft = 1e6;
      toast(`<span class="dim">&gt;&gt;&gt;</span> skills.append(<b>"${name}"</b>)`);
    }
    document.dispatchEvent(new CustomEvent("skill-collected", { detail: { name, isNew, total: collected.size, all: ALL_SKILLS.length } }));
    unlock("firstBite");
    if (collected.size >= ALL_SKILLS.length) unlock("allSkills");
  }

  /* ---------- input ---------- */
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };

  function turn(name) {
    const d = DIRS[name];
    const lastDir = queue.length ? queue[queue.length - 1] : dir;
    if (d.x === -lastDir.x && d.y === -lastDir.y) return;
    if (d.x === lastDir.x && d.y === lastDir.y) return;
    if (queue.length < 3) queue.push(d);
  }

  function gameInView() {
    const r = win.getBoundingClientRect();
    return r.top < innerHeight * .7 && r.bottom > innerHeight * .3;
  }

  document.addEventListener("keydown", e => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "Enter" && (tag === "A" || tag === "BUTTON" || tag === "SUMMARY")) return;
    const k = KEYMAP[e.key];
    if (state === "play") {
      if (k) { e.preventDefault(); turn(k); }
      else if (e.key === " " || e.key === "p" || e.key === "Escape") { e.preventDefault(); pause(); }
    } else if (state === "pause") {
      if (e.key === " " || e.key === "p" || k) { e.preventDefault(); resume(); if (k) turn(k); }
    } else if ((k || e.key === "Enter") && gameInView()) {
      if (k && !win.classList.contains("focused") && e.key.startsWith("Arrow") && state === "demo") {
        // only hijack arrows once the player has shown intent: hovering the game window
        if (!win.matches(":hover")) return;
      }
      e.preventDefault(); start();
    }
  }, { passive: false });

  // swipe
  let ts = null;
  stage.addEventListener("touchstart", e => { const t = e.touches[0]; ts = { x: t.clientX, y: t.clientY }; }, { passive: true });
  stage.addEventListener("touchmove", e => { if (state === "play") e.preventDefault(); }, { passive: false });
  stage.addEventListener("touchend", e => {
    if (!ts) return;
    const t = e.changedTouches[0], dx = t.clientX - ts.x, dy = t.clientY - ts.y;
    ts = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) { if (state === "play") pause(); else if (state === "pause") resume(); return; }
    if (state !== "play") return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  document.querySelectorAll("#dpad button").forEach(b => b.addEventListener("click", () => {
    if (state !== "play") start(); turn(b.dataset.dir);
  }));

  /* ---------- state changes ---------- */
  function start() {
    reset("play");
    overlay.classList.add("hidden");
    win.classList.add("focused");
    sfx.click();
  }
  function pause() {
    state = "pause";
    showOverlay(">>> paused", "time.sleep(∞) — press space to resume", "▶ resume");
  }
  function resume() {
    state = "play"; overlay.classList.add("hidden"); last = performance.now();
  }
  function showOverlay(title, sub, btn) {
    $("goTitle").innerHTML = title;
    $("goSub").innerHTML = sub;
    $("startBtn").textContent = btn;
    overlay.classList.remove("hidden");
  }
  function gameOver(reason) {
    state = "over";
    sfx.die();
    stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
    const newBest = score > best;
    if (newBest) { best = score; store.set("best", best); }
    updateHud();
    unlock("gameOver");
    showOverlay(
      `<span style="color:var(--pink)">Traceback</span>`,
      `<span style="text-align:left;display:block">  File "snake.py", line ${score + 1}, in &lt;module&gt;<br><span style="color:var(--pink)">${reason}</span><br><br>score = <b style="color:var(--py-yellow)">${score}</b>${newBest ? '  <span style="color:var(--green)"># new best!</span>' : ""}</span>`,
      "↻ try again"
    );
    win.classList.remove("focused");
  }
  $("startBtn").addEventListener("click", () => (state === "pause" ? resume() : start()));
  window.SnakeGame = {
    start() { win.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(start, 500); },
    collected, ALL_SKILLS,
    peek: () => ({ state, head: snake[0], food, dir }),
  };

  /* ---------- demo AI (attract mode) ---------- */
  function aiChoose() {
    const head = snake[0];
    const opts = Object.values(DIRS).filter(d => !(d.x === -dir.x && d.y === -dir.y));
    const safe = opts.filter(d => {
      const nx = head.x + d.x, ny = head.y + d.y;
      return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !snake.slice(0, -1).some(s => s.x === nx && s.y === ny);
    });
    if (!safe.length) return dir;
    safe.sort((a, b) => {
      const da = Math.abs(head.x + a.x - food.x) + Math.abs(head.y + a.y - food.y);
      const db = Math.abs(head.x + b.x - food.x) + Math.abs(head.y + b.y - food.y);
      return da - db + (Math.random() - .5) * .3;
    });
    return safe[0];
  }

  /* ---------- step ---------- */
  function step() {
    if (state === "demo") dir = aiChoose();
    else if (queue.length) dir = queue.shift();

    const head = snake[0];
    const nx = head.x + dir.x, ny = head.y + dir.y;

    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
      if (state === "demo") return reset("demo");
      return gameOver("WallError: hit the edge of the board");
    }
    // moving into the current tail cell is legal because the tail moves away
    if (snake.slice(0, -1).some(s => s.x === nx && s.y === ny)) {
      if (state === "demo") return reset("demo");
      return gameOver("RecursionError: snake bit its own tail");
    }

    let grow = false;
    if (nx === food.x && ny === food.y) {
      grow = true;
      burst(food.x, food.y, "#ffd43b");
      if (state === "play") {
        score++; sfx.eat(); collect(food.name);
        floaters.push({ x: food.x, y: food.y, text: "+" + food.name, t: 0 });
        stepMs = Math.max(62, stepMs - 2.5);
        pop(scoreEl);
        if (score >= 10) unlock("score10");
        if (score >= 25) unlock("score25");
      }
    }
    const ateFood = grow;
    if (bug && nx === bug.x && ny === bug.y) {
      score += 3; grow = true; sfx.eat();
      burst(bug.x, bug.y, "#ff7b9c");
      floaters.push({ x: bug.x, y: bug.y, text: "bug squashed +3", t: 0 });
      toast(`🐛 <b>bug fixed!</b> <span class="dim">+3 · tests passing</span>`);
      bug = null; pop(scoreEl);
    }
    if (bug && --bug.ttl <= 0) bug = null;

    // shift positions; each index interpolates from its own previous cell
    const old = snake.map(s => ({ x: s.x, y: s.y }));
    const next = [{ x: nx, y: ny }, ...old];
    if (!grow) next.pop();
    snake = next.map((p, i) => {
      const prev = old[Math.min(i, old.length - 1)];
      return { x: p.x, y: p.y, px: prev.x, py: prev.y };
    });
    if (ateFood) { placeFood(); maybeBug(); }
    if (state === "play") updateHud();
  }

  function burst(cx, cy, color) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3;
      particles.push({ x: (cx + .5) * CELL, y: (cy + .5) * CELL, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
    }
  }

  /* ---------- drawing ---------- */
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(t) {
    const a = [75, 139, 190], b = [255, 212, 59];
    return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
  }
  function rr(x, y, w, h, r) {
    g.beginPath();
    if (w <= 0 || h <= 0) return;
    g.roundRect ? g.roundRect(x, y, w, h, Math.max(0, r)) : g.rect(x, y, w, h);
  }

  function drawBoard() {
    g.fillStyle = "#0b1016";
    g.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if ((x + y) % 2) { g.fillStyle = "rgba(255,255,255,.018)"; g.fillRect(x * CELL, y * CELL, CELL, CELL); }
    }
    g.fillStyle = "rgba(75,139,190,.18)";
    for (let y = 1; y < ROWS; y++) for (let x = 1; x < COLS; x++) {
      g.fillRect(x * CELL - .75, y * CELL - .75, 1.5, 1.5);
    }
  }

  function drawFood(now) {
    const t = (now - food.born) / 1000;
    const appear = Math.max(0.01, Math.min(1, t * 4));
    const pulse = 1 + Math.sin(now / 220) * .06;
    const s = CELL * .88 * appear * pulse;
    const cx = (food.x + .5) * CELL, cy = (food.y + .5) * CELL;
    g.save();
    g.shadowColor = "rgba(255,212,59,.7)"; g.shadowBlur = 16;
    g.fillStyle = "#1b2430";
    rr(cx - s / 2, cy - s / 2, s, s, s * .28); g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = "#ffd43b"; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = "#ffd43b";
    const fs = food.label.length > 2 ? CELL * .32 : CELL * .42;
    g.font = `800 ${fs}px "JetBrains Mono", monospace`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(food.label, cx, cy + 1);
    g.restore();
  }

  function drawBug(now) {
    if (!bug) return;
    const cx = (bug.x + .5) * CELL, cy = (bug.y + .5) * CELL;
    const blink = bug.ttl < 12 && Math.floor(now / 120) % 2;
    if (blink) return;
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.sin(now / 90) * .2);
    g.font = `${CELL * .8}px serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "#ff7b9c"; g.shadowBlur = 12;
    g.fillText("🐛", 0, 1);
    g.restore();
  }

  function drawSnake(a) {
    const n = snake.length;
    const pos = snake.map(s => ({ x: (lerp(s.px, s.x, a) + .5) * CELL, y: (lerp(s.py, s.y, a) + .5) * CELL }));
    // body connectors
    g.lineCap = "round"; g.lineJoin = "round";
    for (let i = n - 1; i > 0; i--) {
      const t = 1 - i / n;
      g.strokeStyle = mix(t);
      g.lineWidth = CELL * (.62 + t * .18);
      g.beginPath(); g.moveTo(pos[i].x, pos[i].y); g.lineTo(pos[i - 1].x, pos[i - 1].y); g.stroke();
    }
    // segments
    for (let i = n - 1; i >= 0; i--) {
      const t = 1 - i / n;
      const s = CELL * (.66 + t * .18);
      g.fillStyle = mix(t);
      rr(pos[i].x - s / 2, pos[i].y - s / 2, s, s, s * .35); g.fill();
      if (i % 3 === 1) { // scale shine
        g.fillStyle = "rgba(255,255,255,.12)";
        rr(pos[i].x - s / 4, pos[i].y - s / 4, s / 2.4, s / 2.4, 3); g.fill();
      }
    }
    // head details
    const h = pos[0], d = dir;
    const hs = CELL * .9;
    g.save();
    g.shadowColor = "rgba(255,212,59,.6)"; g.shadowBlur = 14;
    g.fillStyle = "#ffd43b";
    rr(h.x - hs / 2, h.y - hs / 2, hs, hs, hs * .38); g.fill();
    g.restore();
    // eyes
    const px = -d.y, py = d.x;
    const ex = h.x + d.x * CELL * .14, ey = h.y + d.y * CELL * .14;
    for (const side of [-1, 1]) {
      const x = ex + px * side * CELL * .2, y = ey + py * side * CELL * .2;
      g.fillStyle = "#0b1016"; g.beginPath(); g.arc(x, y, CELL * .11, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x + d.x * 1.2, y + d.y * 1.2, CELL * .04, 0, Math.PI * 2); g.fill();
    }
    // tongue
    tongue += .08;
    if (Math.sin(tongue * 3) > .4) {
      const tx = h.x + d.x * hs * .5, ty = h.y + d.y * hs * .5;
      const L = CELL * .32;
      g.strokeStyle = "#ff7b9c"; g.lineWidth = 2; g.lineCap = "round";
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + d.x * L, ty + d.y * L);
      g.moveTo(tx + d.x * L, ty + d.y * L); g.lineTo(tx + d.x * L * 1.3 + px * L * .3, ty + d.y * L * 1.3 + py * L * .3);
      g.moveTo(tx + d.x * L, ty + d.y * L); g.lineTo(tx + d.x * L * 1.3 - px * L * .3, ty + d.y * L * 1.3 - py * L * .3);
      g.stroke();
    }
  }

  function drawFx() {
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vx *= .93; p.vy *= .93; p.life -= .03;
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.color;
      g.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    g.globalAlpha = 1;
    floaters = floaters.filter(f => f.t < 1);
    for (const f of floaters) {
      f.t += .015;
      g.globalAlpha = 1 - f.t;
      g.fillStyle = "#7ee787";
      g.font = `700 ${Math.max(11, CELL * .5)}px "JetBrains Mono", monospace`;
      g.textAlign = "center";
      const x = Math.min(SIZE - 60, Math.max(60, (f.x + .5) * CELL));
      g.fillText(f.text, x, (f.y + .2) * CELL - f.t * 40);
    }
    g.globalAlpha = 1;
  }

  /* ---------- loop ---------- */
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible && state !== "play") { last = now; return; }
    const dt = Math.min(250, now - (last || now));
    last = now;
    if (state === "play" || state === "demo") {
      acc += dt;
      while (acc >= stepMs) { acc -= stepMs; step(); if (state !== "play" && state !== "demo") break; }
      alpha = acc / stepMs;
    } else alpha = 1;
    drawBoard();
    drawFood(now);
    drawBug(now);
    drawSnake(Math.min(1, alpha));
    drawFx();
  }

  reset("demo");
  bestEl.textContent = best;
  requestAnimationFrame(loop);
})();
