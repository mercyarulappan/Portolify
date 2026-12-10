/* Starry night: twinkling stars plus an occasional shooting star */
const cv = document.getElementById("sky"), cx = cv.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, stars = [], shoot = null;

function resize() {
  W = cv.width = innerWidth; H = cv.height = innerHeight;
  const n = Math.round(W * H / 5500);
  stars = Array.from({length: n}, () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: Math.random() * 1.3 + .2, p: Math.random() * 6.28, s: Math.random() * .02 + .005
  }));
}
function draw() {
  cx.clearRect(0, 0, W, H);
  for (const s of stars) {
    s.p += s.s;
    cx.globalAlpha = .45 + .55 * Math.abs(Math.sin(s.p));
    cx.fillStyle = "#fff";
    cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.28); cx.fill();
  }
  if (!shoot && !still && Math.random() < .002) shoot = {x: Math.random() * W * .7, y: Math.random() * H * .35, l: 0};
  if (shoot) {
    const g = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - 90, shoot.y - 45);
    g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
    cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(shoot.x, shoot.y); cx.lineTo(shoot.x - 90, shoot.y - 45); cx.stroke();
    shoot.x += 9; shoot.y += 4.5; shoot.l++;
    if (shoot.l > 60) shoot = null;
  }
  if (!still) requestAnimationFrame(draw);
}
addEventListener("resize", () => { resize(); if (still) draw(); });
resize(); draw();
document.getElementById("yr").textContent = new Date().getFullYear();
