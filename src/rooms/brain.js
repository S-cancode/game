// Room 1 — The Word Machine: next-word prediction as a Galton board, tokens as blocks, a neural net sculpture.
import { THREE, CANNON, mat, glassMat, woodTexture } from '../engine.js';
import { labelSprite } from './common.js';

export function wordCubeTexture(word, bg = '#7c4dff', fg = '#fff') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 240);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = 92;
  g.font = `900 ${s}px Nunito, system-ui`;
  while (g.measureText(word).width > 220 && s > 30) { s -= 6; g.font = `900 ${s}px Nunito, system-ui`; }
  g.fillText(word, 128, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildBrain(ctx) {
  const { f, engine, ui, def } = ctx;
  const Z = 7.0;              // board centre plane
  const BW = 7.0;             // board width
  const WORDS = ['pizza', 'bed', 'sofa', 'mat', 'floor', 'chair', 'moon'];

  // ---- Galton board ("Guessing Machine")
  const wood = mat(0xffffff, { map: woodTexture('#6b4a2f'), rough: 0.7 });
  const frameM = mat(0x2b3345, { rough: 0.4, metal: 0.4 });
  f.box(0, 2.45, Z + 0.3, BW + 0.2, 4.6, 0.1, wood);                       // back panel
  const glass = new THREE.Mesh(new THREE.BoxGeometry(BW, 4.3, 0.03), glassMat());
  f.add(glass, 0, 2.4, Z - 0.28);
  const glassBody = new CANNON.Body({ mass: 0 });
  glassBody.addShape(new CANNON.Box(new CANNON.Vec3(BW / 2, 2.15, 0.02)));
  const gp = f.toWorld(0, 2.4, Z - 0.28);
  glassBody.position.set(gp.x, gp.y, gp.z);
  const gq = f.worldQuat(); glassBody.quaternion.set(gq.x, gq.y, gq.z, gq.w);
  engine.world.addBody(glassBody);
  f.box(-BW / 2 - 0.05, 2.45, Z, 0.1, 4.6, 0.62, frameM);
  f.box(BW / 2 + 0.05, 2.45, Z, 0.1, 4.6, 0.62, frameM);
  f.box(0, 0.2, Z, BW + 0.2, 0.4, 0.62, frameM);
  f.box(0, 4.8, Z, BW + 0.2, 0.12, 0.62, frameM, { collide: false });

  // pegs
  const pegM = mat(0xd9dde6, { metal: 0.8, rough: 0.25 });
  const pegGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12);
  const rows = [3.45, 3.1, 2.75, 2.4, 2.05, 1.7];
  rows.forEach((y, r) => {
    const off = (r % 2) * 0.22;  // symmetric grid: row 0 has a peg exactly under the nozzle
    for (let k = -8; k <= 8; k++) {
      const x = k * 0.44 + off;
      if (Math.abs(x) > BW / 2 - 0.2) continue;
      const peg = new THREE.Mesh(pegGeo, pegM);
      peg.rotation.x = Math.PI / 2;
      peg.castShadow = true;
      f.add(peg, x, y, Z);
      const b = new CANNON.Body({ mass: 0 });
      b.addShape(new CANNON.Box(new CANNON.Vec3(0.045, 0.045, 0.3)));
      const p = f.toWorld(x, y, Z);
      b.position.set(p.x, p.y, p.z);
      const q = f.worldQuat(new THREE.Euler(0, 0, Math.PI / 4));
      b.quaternion.set(q.x, q.y, q.z, q.w);
      engine.world.addBody(b);
    }
  });
  // bins
  const binW = BW / WORDS.length;
  for (let k = 1; k < WORDS.length; k++) f.box(-BW / 2 + k * binW, 0.9, Z, 0.05, 1.0, 0.56, frameM);
  WORDS.forEach((w, k) => {
    const s = labelSprite(w, { bg: k === 3 ? 'rgba(124,77,255,.95)' : 'rgba(29,35,48,.85)', scale: 0.8 });
    s.position.copy(new THREE.Vector3(-BW / 2 + (k + 0.5) * binW, 0.2, Z - 0.5));
    f.group.add(s);
  });
  // top sentence banner
  const banner = labelSprite('The cat sat on the ___', { bg: 'rgba(124,77,255,.95)', size: 80, scale: 1.4 });
  banner.position.set(0, 4.4, Z - 0.5);
  f.group.add(banner);

  // dispenser nozzle that moves across the top
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 20, 1, true), mat(0x7c4dff, { rough: 0.4, metal: 0.3 }));
  nozzle.rotation.x = Math.PI;
  f.add(nozzle, 0, 4.1, Z);

  // balls (pool)
  const ballGeo = new THREE.SphereGeometry(0.13, 20, 14);
  const balls = [];
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.72 + Math.random() * 0.12, 0.7, 0.6), roughness: 0.3 }));
    const o = f.dynamic(m, new CANNON.Sphere(0.13), 0.1, 0, 4, Z, { material: engine.mats.bouncy, linearDamping: 0.02, sleep: false });
    engine.world.removeBody(o.body);
    o.parked = true;
    m.visible = false;
    balls.push(o);
  }

  // result screen
  const scr = ctx.screen(3.2, 2.1, 6.0, 2.4, Z + 0.2, Math.PI);

  let temp = 'low';
  const doneTemps = new Set();
  function drawChart(counts, total) {
    scr.draw((g, w, h) => {
      g.fillStyle = '#fff'; g.font = '800 40px Nunito, system-ui'; g.textAlign = 'left';
      g.fillText('Next-word guesses', 30, 58);
      g.font = '700 28px Nunito, system-ui'; g.fillStyle = temp === 'low' ? '#9fe8ff' : '#ffb38a';
      g.fillText(`Creativity: ${temp === 'low' ? 'LOW (safe guesses)' : 'HIGH (surprising!)'}`, 30, 100);
      const max = Math.max(1, ...counts);
      const bw = (w - 60) / counts.length;
      counts.forEach((c, k) => {
        const bh = (c / max) * (h - 230);
        g.fillStyle = k === 3 ? '#a98bff' : '#5b6a88';
        g.fillRect(30 + k * bw + 8, h - 70 - bh, bw - 16, bh);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 24px Nunito, system-ui';
        g.fillText(WORDS[k], 30 + k * bw + bw / 2, h - 36);
        if (total) g.fillText(Math.round((c / total) * 100) + '%', 30 + k * bw + bw / 2, h - 80 - bh);
      });
    });
  }
  drawChart(new Array(7).fill(0), 0);

  let dropping = null;
  function drop() {
    if (dropping) return;
    dropping = { i: 0, t: 0, settle: 0, temp };
    balls.forEach(b => { b.mesh.visible = false; if (!b.parked) { engine.world.removeBody(b.body); b.parked = true; } });
    ui.toast(temp === 'low' ? 'Low creativity: the AI plays it safe…' : 'High creativity: the AI takes chances…');
  }
  const tempBtn = ctx.button('Creativity: LOW', 2.6, Z - 2.4, () => {
    temp = temp === 'low' ? 'high' : 'low';
    tempBtn.setLabel(`Creativity: ${temp.toUpperCase()}`);
    drawChart(new Array(7).fill(0), 0);
  }, { color: '#ffb000' });
  ctx.button('Drop 28 words!', -2.6, Z - 2.4, drop, { color: def.color });

  engine.onUpdate((dt, t) => {
    // nozzle motion
    const nx = temp === 'low' ? Math.sin(t * 6) * 0.08 : Math.sin(t * 2.3) * 2.6;
    nozzle.position.x = nx;
    if (!dropping) return;
    dropping.t += dt;
    if (dropping.i < balls.length && dropping.t > dropping.i * 0.11) {
      const b = balls[dropping.i++];
      const x = dropping.temp === 'low' ? (Math.random() - 0.5) * 0.12 : (Math.random() - 0.5) * 5.6;
      const p = f.toWorld(x, 4.0, Z);
      b.body.position.set(p.x, p.y, p.z);
      b.body.velocity.set(0, -0.5, 0);
      b.body.angularVelocity.setZero();
      if (b.parked) { engine.world.addBody(b.body); b.parked = false; }
      b.body.wakeUp();
      b.mesh.visible = true;
    }
    if (dropping.i >= balls.length) {
      dropping.settle += dt;
      const counts = new Array(7).fill(0);
      let total = 0;
      for (const b of balls) {
        const l = f.toLocal(new THREE.Vector3().copy(b.body.position));
        if (l.y < 1.5 && Math.abs(l.z - Z) < 0.5) {
          const k = Math.min(6, Math.max(0, Math.floor((l.x + BW / 2) / binW)));
          counts[k]++; total++;
        }
      }
      drawChart(counts, total);
      if (dropping.settle > 3.5) {
        doneTemps.add(dropping.temp);
        const best = WORDS[counts.indexOf(Math.max(...counts))];
        ui.toast(`The machine's favourite next word: "${best}". ${dropping.temp === 'low' ? 'Now try HIGH creativity!' : 'See how the guesses spread out?'}`, true, 4500);
        dropping = null;
        if (doneTemps.size === 2) ui.award(def.id, 'exp');
      }
    }
  });

  // ---- token table: "Unbelievable pizza!" as token blocks
  ctx.table(-5.2, 1.2, 3.4, 1.2);
  const toks = ['Un', 'believ', 'able', ' pizza', '!'];
  const cols = ['#7c4dff', '#ff7a3d', '#1fa463', '#2f7bf6', '#e0483e'];
  toks.forEach((tk, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ map: wordCubeTexture(tk.trim() || tk, cols[i]), roughness: 0.45 }));
    ctx.grabbable(m, new CANNON.Box(new CANNON.Vec3(0.21, 0.21, 0.21)), 0.6, -3.9 - i * 0.66, 1.12, 1.2, `Grab token "${tk.trim()}"`);
  });
  const tl = labelSprite('"Unbelievable pizza!" = 5 tokens', { scale: 0.8 });
  tl.position.set(-5.2, 1.9, 1.2);
  f.group.add(tl);

  // ---- neural network sculpture
  const layers = [3, 5, 5, 3];
  const nodes = [];
  const nodeM = new THREE.MeshStandardMaterial({ color: 0xcfc2ff, emissive: 0x7c4dff, emissiveIntensity: 0.6, roughness: 0.3 });
  const netG = new THREE.Group();
  layers.forEach((n, li) => {
    const col = [];
    for (let k = 0; k < n; k++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), nodeM);
      s.position.set(li * 0.9, (k - (n - 1) / 2) * 0.5, 0);
      s.castShadow = true;
      netG.add(s);
      col.push(s.position.clone());
    }
    nodes.push(col);
  });
  const edges = [];
  const lineGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let li = 0; li < layers.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) { pts.push(a, b); edges.push([a, b]); }
  lineGeo.setFromPoints(pts);
  netG.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x9d86ff, transparent: true, opacity: 0.45 })));
  const pulses = [];
  const pulseM = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pulseM);
    netG.add(p);
    pulses.push({ mesh: p, e: edges[Math.floor(Math.random() * edges.length)], t: Math.random() });
  }
  netG.position.set(-7.6, 2.6, 8.4);
  f.group.add(netG);
  const nl = labelSprite('A tiny neural network', { scale: 0.7 });
  nl.position.set(-6.2, 4.0, 8.4);
  f.group.add(nl);
  engine.onUpdate((dt) => {
    for (const p of pulses) {
      p.t += dt * 1.4;
      if (p.t >= 1) { p.t = 0; p.e = edges[Math.floor(Math.random() * edges.length)]; }
      p.mesh.position.lerpVectors(p.e[0], p.e[1], p.t);
    }
  });
}
