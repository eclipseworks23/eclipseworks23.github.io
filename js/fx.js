/* Shared effects: storage, toasts, XP/achievements, sound, cursor snake */
(() => {
  const P = window.PORTFOLIO;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- safe storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("yk_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("yk_" + k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- toasts ---------- */
  const toastBox = document.getElementById("toasts");
  function toast(html, kind = "") {
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.innerHTML = html;
    toastBox.appendChild(el);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(() => el.remove(), 3100);
  }

  /* ---------- sound (tiny WebAudio synth) ---------- */
  let ctx = null;
  let muted = store.get("muted", false);
  function beep(freq = 440, dur = 0.08, type = "square", vol = 0.04, slide = 0) {
    if (muted) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch {}
  }
  const sfx = {
    eat: () => { beep(660, .07, "square", .035); setTimeout(() => beep(990, .08, "square", .03), 60); },
    die: () => beep(300, .45, "sawtooth", .04, -240),
    ach: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .1, "triangle", .05), i * 80)),
    click: () => beep(880, .03, "square", .02),
    toggle() { muted = !muted; store.set("muted", muted); return muted; },
    get muted() { return muted; },
  };

  /* ---------- XP + achievements ---------- */
  const unlocked = new Set(store.get("ach", []));
  const totalXp = P.achievements.reduce((s, a) => s + a.xp, 0);
  const xpVal = document.getElementById("xpVal");
  const xpFill = document.getElementById("xpFill");
  const xpBtn = document.getElementById("xpBtn");
  const achList = document.getElementById("achList");

  function xpNow() { return P.achievements.filter(a => unlocked.has(a.id)).reduce((s, a) => s + a.xp, 0); }
  function renderXp() {
    const xp = xpNow();
    xpVal.textContent = xp;
    xpFill.style.width = (xp / totalXp) * 100 + "%";
    achList.innerHTML = P.achievements.map(a => `
      <li class="${unlocked.has(a.id) ? "got" : ""}">
        <span class="a-ico">${unlocked.has(a.id) ? a.icon : "🔒"}</span>
        <span><div class="a-t">${a.title} <span class="dim">+${a.xp}</span></div><div class="a-d">${a.desc}</div></span>
      </li>`).join("");
  }
  function unlock(id) {
    if (unlocked.has(id)) return;
    const a = P.achievements.find(x => x.id === id);
    if (!a) return;
    unlocked.add(id);
    store.set("ach", [...unlocked]);
    renderXp();
    xpBtn.classList.remove("bump"); void xpBtn.offsetWidth; xpBtn.classList.add("bump");
    if (id !== "boot") { toast(`<span>${a.icon}</span> achievement unlocked: <b>${a.title}</b> <span class="dim">+${a.xp}xp</span>`, "ach"); sfx.ach(); }
  }
  renderXp();

  const panel = document.getElementById("achPanel");
  xpBtn.addEventListener("click", e => { e.stopPropagation(); panel.classList.toggle("open"); });
  document.getElementById("achClose").addEventListener("click", () => panel.classList.remove("open"));
  document.addEventListener("click", e => { if (!panel.contains(e.target)) panel.classList.remove("open"); });

  /* ---------- cursor snake ---------- */
  function cursorSnake() {
    const c = document.getElementById("cursorSnake");
    if (reduced || matchMedia("(pointer: coarse)").matches) { c.remove(); return; }
    const g = c.getContext("2d");
    const N = 22;
    let W, H, dpr;
    const pts = Array.from({ length: N }, () => ({ x: innerWidth / 2, y: innerHeight / 2 }));
    const mouse = { x: innerWidth / 2, y: innerHeight / 2, moved: 0 };
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
      c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px";
    }
    size();
    addEventListener("resize", size);
    addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = performance.now(); });
    const lerp = (a, b, t) => a + (b - a) * t;
    function mix(t) { // python blue -> yellow
      const a = [75, 139, 190], b = [255, 212, 59];
      return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
    }
    function frame(now) {
      const idle = now - mouse.moved > 2500;
      pts[0].x = lerp(pts[0].x, mouse.x, .35);
      pts[0].y = lerp(pts[0].y, mouse.y, .35);
      for (let i = 1; i < N; i++) {
        pts[i].x = lerp(pts[i].x, pts[i - 1].x, .42);
        pts[i].y = lerp(pts[i].y, pts[i - 1].y, .42);
      }
      g.clearRect(0, 0, W, H);
      g.globalAlpha = idle ? Math.max(0, 1 - (now - mouse.moved - 2500) / 600) * .55 : .55;
      for (let i = N - 1; i >= 0; i--) {
        const t = 1 - i / N;
        const r = (2 + t * 5) * dpr;
        g.fillStyle = mix(t);
        g.beginPath(); g.arc(pts[i].x * dpr, pts[i].y * dpr, r, 0, Math.PI * 2); g.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- tilt on hover ---------- */
  function tilt(el, max = 6) {
    if (reduced || matchMedia("(pointer: coarse)").matches) return;
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${-y * max}deg) rotateY(${x * max}deg) translateY(-3px)`;
      el.style.setProperty("--mx", e.clientX - r.left + "px");
      el.style.setProperty("--my", e.clientY - r.top + "px");
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  }

  window.FX = { store, toast, sfx, unlock, unlocked, cursorSnake, tilt, reduced };
})();
