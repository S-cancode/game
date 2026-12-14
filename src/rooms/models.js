// Room 9 — Model Arena: shoot a ball into the hoop of the AI model that best fits the job.
import { THREE, CANNON, mat, textPanelTexture } from '../engine.js';
import { labelSprite } from './common.js';

const MODELS = [
  { id: 'mini', name: '🚲 Speedy Mini', color: '#1fa463', smart: 2, speed: 5, cost: 1, note: 'Fast and cheap. Great for easy jobs done lots of times.' },
  { id: 'pro', name: '🚗 Balanced Pro', color: '#2f7bf6', smart: 4, speed: 3, cost: 2, note: 'Good at most things. A solid everyday pick.' },
  { id: 'big', name: '🚀 Big Brain', color: '#d6336c', smart: 5, speed: 1, cost: 3, note: 'Super smart but slow and pricey. Save it for the hardest thinking.' },
];
const TASKS = [
  { t: 'Sort 10,000 emails into "urgent" and "not urgent"', best: 'mini', why: 'Easy job, done thousands of times: fast and cheap wins.' },
  { t: 'Plan and build a whole new app with tricky rules', best: 'big', why: 'Hard, deep thinking: this is where the big brain earns its price.' },
  { t: 'Write a friendly school newsletter', best: 'pro', why: 'A medium job: good writing without paying for the biggest brain.' },
  { t: 'Tag 5,000 photos as "cat" or "dog"', best: 'mini', why: 'Simple yes/no choices at huge scale: small model all the way.' },
  { t: 'Find a sneaky bug hiding in a huge program', best: 'big', why: 'Tricky detective work needs the smartest model.' },
];

export function buildModels(ctx) {
  const { f, engine, ui, def } = ctx;
  const HZ = 9.2, RIM_Y = 2.75, RIM_R = 0.45;
  const hoops = MODELS.map((m, i) => {
    const x = -5 + i * 5;
    // pole + backboard
    f.box(x, 1.7, HZ + 1.0, 0.16, 3.4, 0.16, mat(0x39404f, { metal: 0.6, rough: 0.4 }));
    const tex = textPanelTexture({ title: m.name, body: `Smart ${'●'.repeat(m.smart)}${'○'.repeat(5 - m.smart)}\nSpeed ${'●'.repeat(m.speed)}${'○'.repeat(5 - m.speed)}\nCost ${'$'.repeat(m.cost)}`, color: m.color, w: 1024, h: 700, titleSize: 90, bodySize: 80 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 0.08), [mat(0xffffff), mat(0xffffff), mat(0xffffff), mat(0xffffff), mat(0xffffff), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })]);
    f.add(board, x, RIM_Y + 0.75, HZ + 0.55);
    const bb = new CANNON.Body({ mass: 0 });
    bb.addShape(new CANNON.Box(new CANNON.Vec3(1.0, 0.7, 0.04)));
    const bp = f.toWorld(x, RIM_Y + 0.75, HZ + 0.55); bb.position.set(bp.x, bp.y, bp.z);
    const q = f.worldQuat(); bb.quaternion.set(q.x, q.y, q.z, q.w);
    engine.world.addBody(bb);
    // rim (visual torus + ring of physics spheres)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, 0.025, 10, 40), mat(0xff5a1f, { metal: 0.6, rough: 0.3 }));
    rim.rotation.x = Math.PI / 2;
    f.add(rim, x, RIM_Y, HZ);
    const rimBody = new CANNON.Body({ mass: 0 });
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      rimBody.addShape(new CANNON.Sphere(0.03), new CANNON.Vec3(Math.cos(a) * RIM_R, 0, Math.sin(a) * RIM_R));
    }
    const rp = f.toWorld(x, RIM_Y, HZ); rimBody.position.set(rp.x, rp.y, rp.z);
    engine.world.addBody(rimBody);
    // net
    const net = new THREE.Mesh(new THREE.CylinderGeometry(RIM_R, RIM_R * 0.6, 0.5, 16, 3, true), new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 }));
    f.add(net, x, RIM_Y - 0.26, HZ);
    // bracket
    f.box(x, RIM_Y, HZ + 0.35 + 0.1, 0.1, 0.06, 0.3, mat(0x39404f), { collide: false });
    const card = labelSprite(m.note, { scale: 0.62 });
    card.position.set(x, 1.0, HZ - 0.3);
    f.group.add(card);
    return { ...m, x, net };
  });

  // task screen on the right wall
  const scr = ctx.screen(3.8, 2.3, 9.72, 2.6, 4.0, -Math.PI / 2);
  let ti = 0, score = 0, feedback = 'Throw a ball into the hoop of the model you would pick!';
  const answered = new Set();
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#ffb3c9'; g.font = '800 32px Nunito, system-ui';
      g.fillText(`Job ${ti + 1} of ${TASKS.length}:`, 28, 52);
      g.fillStyle = '#fff'; g.font = '900 38px Nunito, system-ui';
      wrap(g, TASKS[ti].t, 28, 104, w - 56, 46);
      g.fillStyle = '#9fe8ff'; g.font = '700 27px Nunito, system-ui';
      wrap(g, feedback, 28, 262, w - 56, 34);
      g.fillStyle = '#6fe3a1'; g.font = '800 28px Nunito, system-ui';
      g.fillText(`Correct picks: ${score}/3`, 28, h - 24);
    });
  }
  function wrap(g, text, x, y, maxW, lh) {
    let line = '';
    for (const wd of text.split(' ')) {
      if (g.measureText(line + wd).width > maxW) { g.fillText(line, x, y); line = ''; y += lh; }
      line += wd + ' ';
    }
    g.fillText(line, x, y);
  }
  draw();
  const tl = labelSprite('📋 Read the job on the screen →', { scale: 0.8 });
  tl.position.set(6.5, 3.9, 4.0);
  f.group.add(tl);

  // ball rack
  const ballTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#e8762c'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#3b1d0a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
    for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const ballM = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.7 });
  f.box(0, 0.45, 1.2, 3.2, 0.08, 0.6, mat(0x39404f, { metal: 0.5 }));
  f.box(0, 0.6, 0.93, 3.2, 0.3, 0.05, mat(0x39404f, { metal: 0.5 }), { collide: true });
  f.box(0, 0.6, 1.47, 3.2, 0.3, 0.05, mat(0x39404f, { metal: 0.5 }), { collide: true });
  f.box(0, 0.22, 1.2, 3.0, 0.44, 0.1, mat(0x39404f, { metal: 0.5 }), { collide: false });
  const balls = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 18), ballM);
    const o = ctx.grabbable(m, new CANNON.Sphere(0.15), 0.6, -1.2 + i * 0.6, 0.66, 1.2, 'Grab ball (click to shoot!)', { material: engine.mats.bouncy, linearDamping: 0.05 });
    o.prevY = 0;
    balls.push(o);
  }
  const rl = labelSprite('🏀 Balls', { scale: 0.7 });
  rl.position.set(0, 1.2, 1.2);
  f.group.add(rl);
  ctx.button('Next job ➡️', 3.2, 0.4, () => { ti = (ti + 1) % TASKS.length; feedback = 'Throw a ball into the hoop of the model you would pick!'; draw(); }, { color: def.color });
  ctx.button('Return balls', -3.2, 0.4, () => balls.forEach(b => { const h = b.body.userData.home; b.body.position.copy(h.p); b.body.velocity.setZero(); b.body.angularVelocity.setZero(); }), { color: '#8a93a6' });

  let cool = 0;
  engine.onUpdate((dt) => {
    cool -= dt;
    for (const b of balls) {
      const l = f.toLocal(new THREE.Vector3().copy(b.body.position));
      if (b.prevY > RIM_Y && l.y <= RIM_Y && cool <= 0) {
        for (const h of hoops) {
          if (Math.hypot(l.x - h.x, l.z - HZ) < RIM_R - 0.05) {
            cool = 1.0;
            const task = TASKS[ti];
            if (h.id === task.best) {
              if (!answered.has(ti)) { answered.add(ti); score++; }
              feedback = `✅ Swish! ${h.name} is a great pick. ${task.why}`;
              ui.toast(`Great pick! ${task.why}`, true, 4000);
              if (score >= 3) ui.award(def.id, 'exp');
              setTimeout(() => { ti = (ti + 1) % TASKS.length; feedback = 'Next job! Pick the best model.'; draw(); }, 3500);
            } else {
              const best = MODELS.find(m => m.id === task.best);
              feedback = `🤔 ${h.name} could work, but ${best.name} is a better fit. ${task.why}`;
              ui.toast(`Hmm, ${best.name} fits better here.`);
            }
            draw();
            h.net.scale.y = 1.4;
          }
        }
      }
      b.prevY = l.y;
    }
    for (const h of hoops) h.net.scale.y += (1 - h.net.scale.y) * Math.min(1, dt * 5);
  });
}
