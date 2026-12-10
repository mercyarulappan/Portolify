/* ===== EDIT YOUR DETAILS HERE ===== */
const me = {
  name: "Priyadharshini E",
  role: "AI & Data Science Trainer, Level 21",
  bio: "B.Tech student at Saveetha Engineering College, Chennai. I build machine learning and full-stack projects and catch bugs before they evolve.",
  types: [["Python","psychic"],["Machine Learning","electric"],["React","water"],["SQL","grass"],["Git","dark"]],
  stats: [["Python",90],["ML / AI",80],["Web dev",75],["SQL",70],["Teamwork",85]],
  projects: [
    {name:"Resume Checker", level:35, type:"psychic", desc:"Scores a resume against a job description and suggests fixes.", moves:["Python","NLP","Flask"], link:"#"},
    {name:"RAG Study Buddy", level:28, type:"water", desc:"Ask questions over your own notes and get cited answers.", moves:["LLM","Vector DB","React"], link:"#"},
    {name:"Job Queue", level:22, type:"electric", desc:"A background job runner with retries and rate limiting.", moves:["Redis","Node.js"], link:"#"}
  ],
  badges: [
    {title:"Boulder Badge", note:"B.Tech AI & Data Science, 2023-2027", color:"#9a8a7a"},
    {title:"Cascade Badge", note:"Add a certification here", color:"#6890f0"},
    {title:"Thunder Badge", note:"Add a hackathon or award here", color:"#f8d030"}
  ],
  links: [["Email","mailto:you@example.com"],["GitHub","https://github.com/"],["LinkedIn","https://linkedin.com/"]]
};
/* ================================== */

const colors = {fire:"#f08030",water:"#6890f0",grass:"#78c850",electric:"#f8d030",psychic:"#f85888",dark:"#705848"};
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

$("name").textContent = me.name;
$("role").textContent = me.role;
$("bio").textContent = me.bio;
document.title = me.name + " | Portfolio";

me.types.forEach(([t, c]) => { const s = el("span", "type", t); s.style.background = colors[c] || colors.dark; $("types").append(s); });

me.stats.forEach(([n, v]) => {
  const r = el("div", "stat", `<span>${n}</span><div class="bar"><i data-v="${v}"></i></div><span>${v}</span>`);
  $("stats").append(r);
});

me.projects.forEach(p => {
  const c = el("article", "mon", `
    <div class="mon-top"><h3>${p.name}</h3><span class="lv">Lv.${p.level}</span></div>
    <div class="hp"><span>HP</span><div class="bar"><i></i></div></div>
    <p>${p.desc}</p>
    <ul class="moves">${p.moves.map(m => `<li>${m}</li>`).join("")}</ul>
    <a href="${p.link}">View project</a>`);
  c.querySelector(".lv").style.background = colors[p.type] || "";
  c.querySelector(".lv").style.color = p.type === "electric" ? "#1d2140" : "";
  $("projects").append(c);
});

me.badges.forEach(b => {
  const li = el("li", "", `<i class="gem"></i><div><b>${b.title}</b><span>${b.note}</span></div>`);
  li.querySelector(".gem").style.setProperty("--c", b.color);
  $("badge-list").append(li);
});

me.links.forEach(([n, h]) => { const a = el("a", "", n); a.href = h; $("links").append(a); });

/* Stat bars fill once when the card scrolls into view */
const fill = () => document.querySelectorAll(".bar i[data-v]").forEach(i => i.style.width = i.dataset.v + "%");
"IntersectionObserver" in window
  ? new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fill(); o.disconnect(); } }).observe($("stats"))
  : fill();

/* Poké Ball: click to shake */
const ball = document.querySelector(".ball");
const shake = () => { ball.classList.remove("open"); void ball.offsetWidth; ball.classList.add("open"); };
ball.addEventListener("click", shake);
ball.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") shake(); });
