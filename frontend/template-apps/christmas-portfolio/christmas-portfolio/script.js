/* String lights along the top */
const lights = document.getElementById("lights");
const palette = ["#ff4d4d", "#ffd54a", "#5ee08a", "#5aa7ff", "#ff8ad8"];
const count = Math.max(10, Math.floor(innerWidth / 46));
for (let i = 0; i < count; i++) {
  const b = document.createElement("i");
  b.className = "bulb";
  b.style.setProperty("--c", palette[i % palette.length]);
  b.style.setProperty("--d", (i % 5) * 0.45 + "s");
  lights.append(b);
}

/* Falling snow */
const cv = document.getElementById("snow"), cx = cv.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, flakes = [];
function resize() {
  W = cv.width = innerWidth; H = cv.height = innerHeight;
  flakes = Array.from({length: Math.round(W / 9)}, () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: Math.random() * 2.6 + .6, v: Math.random() * .9 + .35, d: Math.random() * 6.28
  }));
}
function draw() {
  cx.clearRect(0, 0, W, H);
  cx.fillStyle = "rgba(255,255,255,.85)";
  for (const f of flakes) {
    f.d += .01; f.y += f.v; f.x += Math.sin(f.d) * .5;
    if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
    cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.28); cx.fill();
  }
  if (!still) requestAnimationFrame(draw);
}
addEventListener("resize", () => { resize(); if (still) draw(); });
resize(); draw();
document.getElementById("yr").textContent = new Date().getFullYear();
