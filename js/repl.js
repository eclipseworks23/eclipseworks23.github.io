/* python3 -i yashraj.py — a fake-but-friendly REPL */
(() => {
  const P = window.PORTFOLIO;
  const { toast, unlock, sfx } = window.FX;
  const out = document.getElementById("termOut");
  const input = document.getElementById("termIn");
  const body = document.getElementById("termBody");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const history = [];
  let hIdx = 0, runs = 0;

  function print(html, cls = "") {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.innerHTML = html;
    out.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }
  const go = id => setTimeout(() => document.getElementById(id).scrollIntoView({ behavior: "smooth" }), 400);

  const commands = {
    "help()": () => `<span class="t-y">Available commands</span>
  <span class="t-b">whoami</span>          who is this guy
  <span class="t-b">about()</span>         the short version
  <span class="t-b">skills()</span>        tech stack (and what you've collected)
  <span class="t-b">projects()</span>      things I've built
  <span class="t-b">education()</span>     where I study
  <span class="t-b">contact()</span>       how to reach me
  <span class="t-b">resume()</span>        download my resume (PDF)
  <span class="t-b">hire()</span>          the best command
  <span class="t-b">play()</span>          launch snake.py
  <span class="t-b">goto("projects")</span> jump to a section
  <span class="t-b">import this</span>     zen
  <span class="t-b">clear</span>           clear the screen
<span class="t-dim"># also does basic math: 2**10, (7.6/10)*100 …</span>`,

    "whoami": () => `<span class="t-ok">yashraj</span> — Python backend & full-stack developer · Mumbai, India`,

    "about()": () => `<span class="t-dim">"""</span>
Final-year IT engineering student (Univ. of Mumbai, 2027 · CGPA 7.6).
Python backend first and full-stack when needed. I built a face-recognition
attendance system that marks a whole classroom from one photo.
Currently: learning Python full-stack + AI dev, building Capsule.
Open to relocation.
<span class="t-dim">"""</span>`,

    "skills()": () => {
      const got = window.SnakeGame ? window.SnakeGame.collected : new Set();
      return P.skills.map(s => `<span class="t-y">${s.group}</span> = [${s.items.map(i => got.has(i) ? `<span class="t-ok">"${i}"</span>` : `"${i}"`).join(", ")}]`).join("\n")
        + `\n<span class="t-dim"># green = collected in snake.py (${got.size}/${P.skills.flatMap(s => s.items).length})</span>`;
    },

    "projects()": () => `<span class="t-dim">[</span>
  <span class="t-y">Project</span>(<span class="t-ok">"Face-Recognition Attendance"</span>, stack=[Flask, MongoDB, OpenCV, FaceNet512, Next.js]),
  <span class="t-y">Project</span>(<span class="t-ok">"Capsule — AI chat context ext."</span>, stack=[TypeScript, React, WXT, Zod], status=<span class="t-b">"wip"</span>),
  <span class="t-y">Project</span>(<span class="t-ok">"Smart Water Tank Dashboard"</span>, stack=[Flask, SQLite, Chart.js, ESP32]),
  <span class="t-y">Project</span>(<span class="t-ok">"Library Management DB"</span>, stack=[PostgreSQL]),
<span class="t-dim">]</span>  <span class="t-dim"># goto("projects") for details</span>`,

    "education()": () => `<span class="t-y">Degree</span>(
  name=<span class="t-ok">"B.E. Information Technology"</span>,
  college=<span class="t-ok">"Indala College of Engineering"</span>,
  university=<span class="t-ok">"University of Mumbai"</span>,
  graduating=<span class="t-b">2027</span>, cgpa=<span class="t-b">7.6</span>,
)`,

    "contact()": () => {
      unlock("contact");
      return `{
  <span class="t-ok">"email"</span>:    <a href="mailto:${P.email}">${P.email}</a>,
  <span class="t-ok">"linkedin"</span>: <a href="${P.linkedin}" target="_blank" rel="noopener">${P.linkedin.replace("https://", "")}</a>,
  <span class="t-ok">"github"</span>:   <a href="${P.github}" target="_blank" rel="noopener">${P.github.replace("https://", "")}</a>,
}`;
    },

    "hire()": () => {
      setTimeout(() => toast(`🎉 <b>great choice.</b> <span class="dim">redirecting to contact()…</span>`), 300);
      go("contact");
      return `<span class="t-ok">✔ Candidate(yashraj).hire() → 200 OK</span>
<span class="t-dim">  checking: python ........ ✓
  checking: backend ....... ✓
  checking: ships_tests ... ✓ (34/34)
  checking: team_player ... ✓
  scrolling you to contact() …</span>`;
    },

    "play()": () => { window.SnakeGame && window.SnakeGame.start(); return `<span class="t-ok">launching snake.py …</span> 🐍`; },

    "import this": () => `<span class="t-y">The Zen of Yashraj</span>
Readable code beats clever code.
Tested is better than "works on my machine".
Secrets belong in .env, not in git.
If the implementation is hard to explain, it's a bad idea.
<span class="t-dim"># (with respect to Tim Peters' PEP 20)</span>`,

    "import antigravity": () => `<span class="t-dim">✈ you feel lighter already.</span>`,
    "exit()": () => `<span class="t-dim">Use goto("contact") to leave a message instead 😉</span>`,
    "quit()": () => commands["exit()"](),
    "ls": () => `about.py  skills.py  projects/  journey.md  snake.py  contact.py`,
    "pwd": () => `/home/yashraj/portfolio`,
    "sudo hire yashraj": () => commands["hire()"](),
    "resume()": () => {
      const a = document.createElement("a");
      a.href = "assets/Yashraj_Kumbhar_Resume.pdf"; a.download = "Yashraj_Kumbhar_Resume.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      return `<span class="t-ok">⬇ downloading Yashraj_Kumbhar_Resume.pdf …</span>\n<span class="t-dim">didn't start? <a href="assets/Yashraj_Kumbhar_Resume.pdf" download>click here</a></span>`;
    },
  };
  const aliases = { help: "help()", about: "about()", skills: "skills()", projects: "projects()", education: "education()", contact: "contact()", hire: "hire()", play: "play()", exit: "exit()", quit: "quit()", resume: "resume()" };

  function run(raw) {
    const cmd = raw.trim();
    print(`<span class="prompt">&gt;&gt;&gt;</span> ${esc(raw)}`, "t-cmd");
    if (!cmd) return;
    history.push(cmd); hIdx = history.length;
    runs++; if (runs >= 5) unlock("hacker");

    if (cmd === "clear" || cmd === "cls") { out.innerHTML = ""; return; }

    const key = commands[cmd] ? cmd : aliases[cmd];
    if (key && commands[key]) return print(commands[key]());

    let m;
    if ((m = cmd.match(/^goto\(\s*["'](\w+)["']\s*\)$/))) {
      const map = { about: "about", skills: "skills", projects: "projects", journey: "journey", education: "journey", contact: "contact", top: "top", repl: "repl" };
      if (map[m[1]]) { go(map[m[1]]); return print(`<span class="t-dim">→ scrolling to #${map[m[1]]}</span>`); }
      return print(`<span class="t-err">KeyError: '${esc(m[1])}'</span>`);
    }
    if ((m = cmd.match(/^print\(\s*(["'])(.*)\1\s*\)$/))) return print(esc(m[2]));
    if (/^[\d\s+\-*/().%]+$/.test(cmd) && /\d/.test(cmd)) {
      try {
        const v = Function(`"use strict"; return (${cmd})`)();
        if (typeof v === "number" && isFinite(v)) return print(`<span class="t-b">${+v.toFixed(10)}</span>`);
      } catch {}
      return print(`<span class="t-err">SyntaxError: invalid syntax</span>`);
    }
    if (/^(rm|del)\b/.test(cmd)) return print(`<span class="t-err">PermissionError: nice try 😄</span>`);
    print(`<span class="t-err">NameError: name '${esc(cmd.split(/[\s(]/)[0])}' is not defined</span>\n<span class="t-dim">Did you mean help()?</span>`);
  }

  input.addEventListener("keydown", e => {
    if (e.key === "Enter") { run(input.value); input.value = ""; sfx.click(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (hIdx > 0) input.value = history[--hIdx]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value;
      if (!v) return;
      const opts = Object.keys(commands).filter(c => c.startsWith(v));
      if (opts.length === 1) input.value = opts[0];
      else if (opts.length > 1) print(`<span class="t-dim">${opts.join("   ")}</span>`);
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.innerHTML = ""; }
  });
  body.addEventListener("click", () => { if (!getSelection().toString()) input.focus({ preventScroll: true }); });
  document.querySelectorAll("#termSuggest button").forEach(b => b.addEventListener("click", () => { run(b.textContent); input.focus({ preventScroll: true }); }));

  print(`<span class="t-dim">Python 3.12.4 (yashraj-portfolio) [GCC 13.2] on web
Type "help()" for commands, or just say hi.</span>`);
  print(`<span class="t-dim">&gt;&gt;&gt; </span><span class="t-dim">from yashraj import *</span>`);
  print(`<span class="t-ok">✔ loaded 4 projects, ${P.skills.flatMap(s => s.items).length} skills, 0 bugs (that we know of)</span>`);

  window.REPL = { run };
})();
