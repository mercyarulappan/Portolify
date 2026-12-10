import { DATA } from './data.js'

(() => {
  const panel = document.getElementById('panel');
  const btns = [...document.querySelectorAll('nav button')];
  const order = ['quests','inventory','log','contact'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const views = {
    quests: () => '<h2>Active quests</h2>' + DATA.quests.map(q =>
      `<a class="card" href="${esc(q.url)}"><h3>${esc(q.t)}</h3><p>${esc(q.d)}</p>
       <div class="tags">${q.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><div class="reward">${esc(q.r)}</div></a>`).join(''),
    inventory: () => '<h2>Inventory</h2><div class="slots">' + DATA.inventory.map(s=>`<div class="slot">${esc(s)}</div>`).join('') + '</div>',
    log: () => '<h2>Mission log</h2>' + DATA.log.map(l=>`<div class="card"><h3>${esc(l.t)}</h3><p>${esc(l.d)}</p></div>`).join(''),
    contact: () => `<h2>Open connection</h2><form id="f"><input name="n" placeholder="Your name" required aria-label="Your name">
      <input name="e" type="email" placeholder="Your email" required aria-label="Your email">
      <textarea name="m" rows="5" placeholder="What are we building?" required aria-label="Message"></textarea>
      <button class="btn">Send message</button></form>`
  };
  const seen = new Set();
  function show(name){
    btns.forEach(b => b.classList.toggle('on', b.dataset.panel === name));
    panel.innerHTML = views[name]();
    window.pulseCore && pulseCore();
    seen.add(name);
    document.getElementById('lvl').textContent = String(seen.size).padStart(2,'0');
    document.getElementById('xpbar').style.width = seen.size/4*100 + '%';
    const f = document.getElementById('f');
    if (f) f.onsubmit = e => { e.preventDefault(); const d = new FormData(f);
      location.href = `mailto:${DATA.email}?subject=${encodeURIComponent('Hello from '+d.get('n'))}&body=${encodeURIComponent(d.get('m')+'\n\n'+d.get('e'))}`; };
  }
  btns.forEach(b => b.onclick = () => show(b.dataset.panel));
  addEventListener('keydown', e => { const i = '1234'.indexOf(e.key); if (i>-1 && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) show(order[i]); });
  const clk = document.getElementById('clock');
  (function tick(){ clk.textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); setTimeout(tick, 15000); })();
  show('quests');
})();
