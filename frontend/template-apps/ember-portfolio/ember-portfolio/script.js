document.getElementById("yr").textContent = new Date().getFullYear();

/* Count the stats up once when they scroll into view */
const stats = document.querySelectorAll(".stats dt");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
function run() {
  stats.forEach(el => {
    const to = +el.dataset.to; let n = 0;
    const t = setInterval(() => { n = Math.min(to, n + Math.ceil(to / 30)); el.textContent = n + "+"; if (n >= to) clearInterval(t); }, 35);
  });
}
if (!still && "IntersectionObserver" in window) {
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { run(); o.disconnect(); } }).observe(document.querySelector(".stats"));
}

/* Highlight the active nav link while scrolling */
const links = [...document.querySelectorAll(".top nav a")];
const secs = links.map(a => document.querySelector(a.getAttribute("href")));
addEventListener("scroll", () => {
  let cur = 0;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
  links.forEach((a, i) => a.classList.toggle("on", i === cur));
}, {passive: true});
