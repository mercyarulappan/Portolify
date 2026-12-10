import { DATA } from './data.js'

(() => {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05080d, 0.035);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  cam.position.set(0, 0, 9);

  const core = new THREE.Group(); scene.add(core);
  const cyan = 0x35e0ff, amber = 0xffb02e;
  const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 2),
    new THREE.MeshBasicMaterial({color:cyan, wireframe:true, transparent:true, opacity:.35}));
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshBasicMaterial({color:amber, wireframe:true}));
  const rings = [3.0, 3.6, 4.2].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 160),
      new THREE.MeshBasicMaterial({color: i === 1 ? amber : cyan, transparent:true, opacity:.6}));
    m.rotation.set(Math.random()*3, Math.random()*3, 0); return m;
  });
  core.add(ico, inner, ...rings);

  // star field
  const N = 1800, pos = new Float32Array(N*3);
  for (let i=0;i<N;i++){ const r=12+Math.random()*30, a=Math.random()*6.28, b=Math.acos(2*Math.random()-1);
    pos.set([r*Math.sin(b)*Math.cos(a), r*Math.sin(b)*Math.sin(a), r*Math.cos(b)], i*3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos,3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({color:0x9fdcff, size:.06, transparent:true, opacity:.8}));
  scene.add(stars);

  // orbiting project nodes
  const nodes = DATA.quests.map((_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.25,.25,.25), new THREE.MeshBasicMaterial({color:amber}));
    m.userData.a = i/DATA.quests.length*Math.PI*2; core.add(m); return m;
  });

  let mx=0, my=0, tx=0, ty=0, drag=false, px=0, spin=0;
  addEventListener('mousemove', e => { mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; if(drag){spin+=(e.clientX-px)*.005; px=e.clientX;} });
  addEventListener('mousedown', e => {drag=true; px=e.clientX;}); addEventListener('mouseup', () => drag=false);
  function resize(){ renderer.setSize(innerWidth, innerHeight, false); cam.aspect=innerWidth/innerHeight;
    cam.position.z = innerWidth<900 ? 12 : 9; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.pulseCore = () => { core.scale.setScalar(1.15); };
  const clock = new THREE.Clock();
  (function loop(){
    requestAnimationFrame(loop);
    const t = clock.getElapsedTime() * (reduce ? 0 : 1);
    tx += (mx-tx)*.05; ty += (my-ty)*.05;
    core.rotation.y = t*.15 + spin; core.rotation.x = ty*.6;
    cam.position.x = tx*1.5; cam.lookAt(0,0,0);
    inner.rotation.x = t*.6; inner.rotation.y = t*.8;
    rings.forEach((r,i)=>{ r.rotation.z += .002*(i+1); r.rotation.x += .001; });
    nodes.forEach(n => { n.userData.a += .004; n.position.set(Math.cos(n.userData.a)*3.6, Math.sin(n.userData.a*1.3)*1.2, Math.sin(n.userData.a)*3.6); n.rotation.y += .02; });
    core.scale.lerp(new THREE.Vector3(1,1,1), .08);
    stars.rotation.y = t*.01;
    renderer.render(scene, cam);
  })();

  // mini avatar: spinning wire head-sphere
  const ac = document.getElementById('avatar');
  const ar = new THREE.WebGLRenderer({canvas:ac, alpha:true, antialias:true}); ar.setSize(120,120,false);
  const as = new THREE.Scene(), acam = new THREE.PerspectiveCamera(40,1,.1,10); acam.position.z=3.2;
  const am = new THREE.Mesh(new THREE.DodecahedronGeometry(1,1), new THREE.MeshBasicMaterial({color:amber, wireframe:true}));
  as.add(am);
  (function a(){ requestAnimationFrame(a); am.rotation.y+=.01; am.rotation.x+=.004; ar.render(as,acam); })();
})();
