/* All portfolio content lives here — edit this file to update the site. */
window.PORTFOLIO = {
  name: "Yashraj Kumbhar",
  email: "yashrajk0910@gmail.com",
  github: "https://github.com/eclipseworks23",
  linkedin: "https://linkedin.com/in/yashrajkumbhar0910",

  roles: [
    "Python Backend Developer",
    "Full-Stack Builder",
    "Flask + REST API wrangler",
    "Computer Vision tinkerer",
    "the snake charmer 🐍",
  ],

  // skill groups (each name is also a food in snake.py)
  skills: [
    { group: "languages", icon: "🐍", items: ["Python", "JavaScript", "TypeScript", "SQL"] },
    { group: "backend", icon: "⚙️", items: ["Flask", "REST APIs", "bcrypt"] },
    { group: "frontend", icon: "🎨", items: ["Next.js", "React", "Tailwind CSS", "HTML5", "CSS3"] },
    { group: "ai_and_cv", icon: "👁️", items: ["OpenCV", "DeepFace", "FaceNet512", "NumPy", "SciPy"] },
    { group: "databases", icon: "🗄️", items: ["PostgreSQL", "MongoDB", "SQLite"] },
    { group: "tooling", icon: "🛠️", items: ["Git", "GitHub", "GitHub Actions", "Vitest", "VS Code"] },
  ],

  // short labels drawn on food in the game
  foodLabels: {
    "Python": "Py", "JavaScript": "JS", "TypeScript": "TS", "SQL": "SQL",
    "Flask": "Fl", "REST APIs": "API", "bcrypt": "#",
    "Next.js": "N", "React": "⚛", "Tailwind CSS": "TW", "HTML5": "<>", "CSS3": "{}",
    "OpenCV": "CV", "DeepFace": "DF", "FaceNet512": "512", "NumPy": "np", "SciPy": "sp",
    "PostgreSQL": "PG", "MongoDB": "Mg", "SQLite": "Lt",
    "Git": "git", "GitHub": "GH", "GitHub Actions": "CI", "Vitest": "Vt", "VS Code": "VS",
  },

  achievements: [
    { id: "boot", icon: "🥚", title: "Hatched", desc: "Loaded the portfolio", xp: 5 },
    { id: "firstBite", icon: "🍎", title: "First Bite", desc: "Ate your first skill", xp: 10 },
    { id: "score10", icon: "🐍", title: "Pythonista", desc: "Score 10 in snake.py", xp: 20 },
    { id: "score25", icon: "🐉", title: "Ouroboros", desc: "Score 25 in snake.py", xp: 40 },
    { id: "allSkills", icon: "🏆", title: "Full Stack", desc: "Collect every skill", xp: 60 },
    { id: "gameOver", icon: "💀", title: "Bit Yourself", desc: "Lose a game (it happens)", xp: 5 },
    { id: "explorer", icon: "🧭", title: "Explorer", desc: "Visit every section", xp: 20 },
    { id: "runner", icon: "▶️", title: "Interpreter", desc: "Run about.py", xp: 10 },
    { id: "hacker", icon: "⌨️", title: "REPL Hacker", desc: "Run 5 commands in the shell", xp: 20 },
    { id: "deepDive", icon: "🔍", title: "Code Reviewer", desc: "Expand a project's details", xp: 10 },
    { id: "contact", icon: "📬", title: "Networker", desc: "Copy the email / open a profile", xp: 15 },
    { id: "konami", icon: "🌈", title: "Cheat Code", desc: "↑↑↓↓←→←→BA", xp: 30 },
  ],
};
