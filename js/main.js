/* page wiring: boot, nav, reveals, skills, projects, timeline, easter eggs */
(() => {
  const P = window.PORTFOLIO;
  const { toast, unlock, sfx, tilt, cursorSnake, reduced, store } = window.FX;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ---------- boot sequence ---------- */
  function boot() {
    const box = $("#boot"), lines = $("#bootLines");
    const seen = sessionStorage.getItem("yk_booted");
    const script = [
      ["$ python3 yashraj.py", "b"],
      ["Collecting skills ......................", ""],
      ["  ✔ python  ✔ flask  ✔ opencv  ✔ next.js", "ok"],
      ["Loading projects/ ......... 4 found", ""],
      ["Spawning snake 🐍 ......... ok", "ok"],
      [">>> import yashraj", "y"],
    ];
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      box.classList.add("done");
      sessionStorage.setItem("yk_booted", "1");
      document.dispatchEvent(new Event("booted"));
      setTimeout(() => box.remove(), 700);
    };
    if (seen || reduced) return finish();
    let i = 0;
    const next = () => {
      if (done) return;
      if (i >= script.length) return setTimeout(finish, 450);
      const [t, c] = script[i++];
      const d = document.createElement("div");
      d.className = c; lines.appendChild(d);
      let j = 0;
      const type = () => {
        if (done) return;
        d.textContent = t.slice(0, ++j);
        if (j < t.length) setTimeout(type, i === 1 || i === 6 ? 28 : 6);
        else setTimeout(next, 120);
      };
      type();
    };
    next();
    addEventListener("keydown", finish, { once: true });
    box.addEventListener("click", finish);
  }

  /* ---------- typed roles ---------- */
  function typed() {
    const el = $("#typed");
    let r = 0, i = 0, del = false;
    const tick = () => {
      const word = P.roles[r % P.roles.length];
      i += del ? -1 : 1;
      el.textContent = word.slice(0, i);
      let wait = del ? 35 : 70;
      if (!del && i === word.length) { del = true; wait = 1800; }
      else if (del && i === 0) { del = false; r++; wait = 300; }
      setTimeout(tick, wait);
    };
    tick();
  }

  /* ---------- reveal on scroll ---------- */
  function reveals() {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const sibs = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 70 + "ms";
        el.classList.add("in");
        setTimeout(() => { el.style.transitionDelay = ""; if (el.hasAttribute("data-tilt")) el.style.transition = "transform .15s ease, border-color .3s"; }, 1000);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(el => io.observe(el));
  }

  /* ---------- counters ---------- */
  function counters() {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "";
      const t0 = performance.now(), D = 1400;
      const f = now => {
        const p = Math.min(1, (now - t0) / D), v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      io.unobserve(el);
    }), { threshold: .6 });
    $$("[data-count]").forEach(el => io.observe(el));
  }

  /* ---------- skills grid ---------- */
  const allSkills = P.skills.flatMap(s => s.items);
  function renderSkills() {
    const got = window.SnakeGame.collected;
    $("#skillsGrid").innerHTML = P.skills.map(s => `
      <div class="skill-card reveal">
        <div class="sk-head"><h3>${s.icon} <span class="fn">${s.group}</span></h3><span class="sk-count">${s.items.length} items</span></div>
        <div class="sk-list">${s.items.map(i => `<span class="sk${got.has(i) ? " collected" : ""}" data-skill="${i}">${i}</span>`).join("")}</div>
      </div>`).join("") + `
      <div class="skill-meter reveal" style="grid-column:1/-1">
        <span>collected:</span><span class="bar"><span id="skBar"></span></span><span id="skCount">${got.size}/${allSkills.length}</span>
        <button class="btn btn-ghost btn-sm" id="playBtnSkills">🐍 collect more</button>
      </div>`;
    $("#skBar").style.width = (got.size / allSkills.length) * 100 + "%";
    $("#playBtnSkills").addEventListener("click", () => window.SnakeGame.start());
  }
  document.addEventListener("skill-collected", e => {
    const { name, total, all } = e.detail;
    const el = $(`.sk[data-skill="${CSS.escape(name)}"]`);
    if (el) { el.classList.add("collected"); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    const bar = $("#skBar"); if (bar) bar.style.width = (total / all) * 100 + "%";
    const c = $("#skCount"); if (c) c.textContent = `${total}/${all}`;
  });

  /* ---------- projects ---------- */
  function projects() {
    $$("#filters .chip").forEach(chip => chip.addEventListener("click", () => {
      $$("#filters .chip").forEach(c => c.classList.toggle("active", c === chip));
      const f = chip.dataset.filter;
      $$(".project").forEach(p => {
        const show = f === "all" || p.dataset.tags.split(" ").includes(f);
        p.classList.toggle("hide", !show);
      });
      sfx.click();
    }));
    $$(".p-more").forEach(d => d.addEventListener("toggle", () => { if (d.open) unlock("deepDive"); }));

    // animated face pipeline
    const steps = $$(".pipeline span");
    let k = 0;
    setInterval(() => {
      steps.forEach((s, i) => s.classList.toggle("lit", i === k % (steps.length + 2)));
      k++;
    }, 650);

    // fake live tank readings (decorative)
    const water = $(".tank-water"), val = $("#tankVal");
    let lvl = 68;
    setInterval(() => {
      lvl = Math.max(20, Math.min(95, lvl + (Math.random() - .45) * 12));
      water.style.height = lvl + "%"; val.textContent = Math.round(lvl);
    }, 2000);
  }

  /* ---------- timeline snake path ---------- */
  function timeline() {
    const tl = $("#timeline"), svg = $(".tl-path"), path = $("#tlPath");
    function build() {
      const h = tl.offsetHeight;
      svg.setAttribute("viewBox", `0 0 60 ${h}`);
      let d = `M 23 0`;
      const seg = 80;
      for (let y = 0; y < h; y += seg) d += ` Q ${y / seg % 2 ? 6 : 40} ${y + seg / 2} 23 ${Math.min(h, y + seg)}`;
      path.setAttribute("d", d);
      const L = path.getTotalLength();
      path.style.strokeDasharray = L;
      path.dataset.len = L;
      draw();
    }
    function draw() {
      const L = +path.dataset.len || 0;
      const r = tl.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * .75 - r.top) / r.height));
      path.style.strokeDashoffset = L * (1 - p);
    }
    build();
    addEventListener("resize", build);
    addEventListener("scroll", draw, { passive: true });
  }

  /* ---------- nav, progress, active section ---------- */
  function nav() {
    const navEl = $("#nav"), links = $$("#navLinks a"), prog = $("#progressSnake");
    const visited = new Set(store.get("visited", []));
    const onScroll = () => {
      navEl.classList.toggle("scrolled", scrollY > 20);
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.height = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const ids = links.map(a => a.getAttribute("href").slice(1));
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      const id = e.target.id;
      links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
      visited.add(id); store.set("visited", [...visited]);
      if (ids.every(i => visited.has(i))) unlock("explorer");
    }), { rootMargin: "-45% 0px -50% 0px" });
    ids.forEach(id => io.observe(document.getElementById(id)));

    const burger = $("#burger"), menu = $("#navLinks");
    burger.addEventListener("click", () => menu.classList.toggle("open"));
    links.forEach(a => a.addEventListener("click", () => menu.classList.remove("open")));
  }

  /* ---------- about.py run ---------- */
  function aboutRun() {
    const btn = $("#runAbout"), out = $("#aboutOut");
    btn.addEventListener("click", () => {
      out.classList.add("open");
      out.innerHTML = `<span class="dim">$ python about.py</span>`;
      const lines = [
        `<span class="dim">&gt;&gt;&gt;</span> me = Yashraj()`,
        `<span class="dim">&gt;&gt;&gt;</span> me.philosophy()`,
        `<span class="ok">'tests pass, secrets stay secret'</span>`,
        `<span class="dim">&gt;&gt;&gt;</span> me.relocate and me.graduates == 2027`,
        `<span class="ok">True</span>  <span class="dim"># process finished with exit code 0</span>`,
      ];
      lines.forEach((l, i) => setTimeout(() => { out.insertAdjacentHTML("beforeend", "<br>" + l); }, 220 * (i + 1)));
      btn.textContent = "↻ rerun";
      unlock("runner");
      sfx.click();
    });
  }

  /* ---------- contact ---------- */
  function contact() {
    $("#copyEmail").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(P.email); }
      catch {
        const t = document.createElement("textarea"); t.value = P.email; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); } catch {} t.remove();
      }
      $("#copyLabel").textContent = "copied to clipboard ✓";
      toast(`📋 <b>${P.email}</b> <span class="dim">copied</span>`);
      unlock("contact");
      setTimeout(() => ($("#copyLabel").textContent = "click to copy ⧉"), 2200);
    });
    $$(".c-card[href]").forEach(a => a.addEventListener("click", () => unlock("contact")));
  }

  /* ---------- konami ---------- */
  function konami() {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    addEventListener("keydown", e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === code[i] ? i + 1 : (k === code[0] ? 1 : 0);
      if (i === code.length) {
        i = 0;
        document.body.classList.toggle("party");
        unlock("konami");
        toast(`🌈 <b>rainbow mode</b> <span class="dim">${document.body.classList.contains("party") ? "on" : "off"}</span>`);
      }
    });
  }

  /* ---------- misc ---------- */
  function misc() {
    $("#year").textContent = new Date().getFullYear();
    $("#playBtnHero").addEventListener("click", () => window.SnakeGame.start());
    const mute = $("#muteBtn");
    const setMute = () => (mute.textContent = sfx.muted ? "🔇" : "🔊");
    setMute();
    mute.addEventListener("click", () => { sfx.toggle(); setMute(); });
    const name = $("#heroName");
    name.addEventListener("mouseenter", () => { name.classList.remove("glitch"); void name.offsetWidth; name.classList.add("glitch"); });
    $$("[data-tilt]").forEach(el => tilt(el, el.classList.contains("project") ? 3 : 7));
  }

  /* ---------- init ---------- */
  renderSkills();
  boot();
  nav();
  reveals();
  counters();
  projects();
  timeline();
  aboutRun();
  contact();
  konami();
  misc();
  cursorSnake();
  document.addEventListener("booted", () => { typed(); unlock("boot"); }, { once: true });
  if (!document.getElementById("boot") || $("#boot").classList.contains("done")) { typed(); unlock("boot"); }
})();
