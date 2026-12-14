// Room 3 — Prompt Cannon: every prompt ingredient you add makes the shot more accurate.
import { THREE, CANNON, mat } from '../engine.js';
import { labelSprite } from './common.js';

const PIECES = [
  { key: 'Role', text: 'You are an expert poster designer.' },
  { key: 'Context', text: 'It\'s for my school bake sale on Friday. Kids aged 8 to 11 should want to come.' },
  { key: 'Task', text: 'Make one poster with the date, the time and a giant cupcake. Done = all three are easy to read.' },
  { key: 'Example', text: 'Here\'s a poster I love: bright colours and big bubbly letters.' },
];

function targetTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const rings = ['#ffffff', '#e0483e', '#ffffff', '#e0483e', '#ffc53d'];
  rings.forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(256, 256, 256 - i * 50, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = '#1d2330'; g.font = '900 40px Nunito, system-ui'; g.textAlign = 'center';
  g.fillText('GREAT', 256, 270);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, canvas: c, g };
}

export function buildPrompt(ctx) {
  const { f, engine, ui, def } = ctx;
  const TZ = 10.55, TY = 2.3, TR = 1.3;
  const CZ = -0.5;

  // target on the back wall
  const tt = targetTexture();
  const target = new THREE.Mesh(new THREE.CircleGeometry(TR, 64), new THREE.MeshStandardMaterial({ map: tt.tex, roughness: 0.8 }));
  target.rotation.y = Math.PI;
  f.add(target, 0, TY, TZ);
  const board = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.08, TR + 0.08, 0.12, 64), mat(0x6b4a2f, { rough: 0.7 }));
  board.rotation.x = Math.PI / 2;
  f.add(board, 0, TY, TZ + 0.07);
  const tl = labelSprite('🎯 The perfect answer', { bg: 'rgba(224,72,62,.95)', scale: 1.0 });
  tl.position.set(0, TY + TR + 0.45, TZ - 0.2);
  f.group.add(tl);
  // catch net under target
  f.box(0, 0.25, TZ - 0.6, 6, 0.5, 0.08, mat(0x39404f, { rough: 0.6 }));

  // cannon
  const cannon = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 1.2), mat(0x6b4a2f, { rough: 0.7 }));
  base.position.y = 0.45;
  const wheelM = mat(0x2b3345, { rough: 0.5, metal: 0.5 });
  for (const sx of [-0.58, 0.58]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), wheelM);
    w.rotation.z = Math.PI / 2;
    w.position.set(sx, 0.42, 0);
    cannon.add(w);
  }
  const pivot = new THREE.Group();
  pivot.position.y = 0.85;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.8, 24), mat(0x39404f, { rough: 0.3, metal: 0.8 }));
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.5;
  const ringM = mat(def.color, { rough: 0.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 8, 24), ringM);
  ring.position.z = 1.35;
  pivot.add(barrel, ring);
  cannon.add(base, pivot);
  cannon.traverse(o => { if (o.isMesh) o.castShadow = true; });
  f.add(cannon, 0, 0, CZ);
  const cb = new CANNON.Body({ mass: 0 });
  cb.addShape(new CANNON.Box(new CANNON.Vec3(0.7, 0.6, 0.7)));
  const cp = f.toWorld(0, 0.6, CZ);
  cb.position.set(cp.x, cp.y, cp.z);
  engine.world.addBody(cb);

  // prompt screen
  const scr = ctx.screen(4.2, 2.2, -5.2, 2.5, 6.2, Math.PI * 0.75, 1024);
  const on = { Role: false, Context: false, Task: false, Example: false };
  const count = () => Object.values(on).filter(Boolean).length;
  const spread = () => [0.16, 0.09, 0.05, 0.022, 0.006][count()];
  let lastResult = 'Fire the cannon to see how close you get!';
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#ffb38a'; g.font = '800 40px Nunito, system-ui';
      g.fillText('Your prompt:', 28, 54);
      g.fillStyle = '#fff'; g.font = '600 26px Nunito, system-ui';
      let y = 100;
      const lines = ['Make a poster.', ...PIECES.filter(p => on[p.key]).map(p => `[${p.key}] ${p.text}`)];
      for (const ln of lines) {
        const words = ln.split(' ');
        let line = '';
        for (const wd of words) {
          if (g.measureText(line + wd).width > w - 56) { g.fillText(line, 28, y); line = ''; y += 31; }
          line += wd + ' ';
        }
        g.fillText(line, 28, y); y += 36;
      }
      const acc = Math.round((1 - spread() / 0.16) * 100);
      g.fillStyle = '#39404f'; g.fillRect(28, h - 110, w - 56, 34);
      g.fillStyle = acc > 90 ? '#1fa463' : acc > 50 ? '#ffb000' : '#e0483e';
      g.fillRect(28, h - 110, (w - 56) * Math.max(0.04, acc / 100), 34);
      g.fillStyle = '#fff'; g.font = '800 28px Nunito, system-ui';
      g.fillText(`Aim accuracy: ${acc}%`, 40, h - 83);
      g.fillStyle = '#9fe8ff'; g.font = '700 30px Nunito, system-ui';
      g.fillText(lastResult, 28, h - 28);
    });
  }
  draw();

  // toggle buttons
  PIECES.forEach((p, i) => {
    const btn = ctx.button(`${p.key}: OFF`, 4.5 - i * 3, -4.2, () => {
      on[p.key] = !on[p.key];
      btn.setLabel(`${p.key}: ${on[p.key] ? 'ON ✓' : 'OFF'}`);
      btn.cap.material = mat(on[p.key] ? '#1fa463' : '#8a93a6', { rough: 0.3 });
      draw();
    }, { color: '#8a93a6' });
  });

  // projectiles
  const balls = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), mat(0x1d2330, { rough: 0.3, metal: 0.6 }));
    const o = f.dynamic(m, new CANNON.Sphere(0.17), 1.2, 0, 1, CZ, { sleep: true, linearDamping: 0.01 });
    engine.world.removeBody(o.body);
    o.parked = true; m.visible = false;
    balls.push(o);
  }
  let next = 0;
  const flying = [];
  const splats = [];
  let hitBull = false;
  function fire() {
    const b = balls[next++ % balls.length];
    if (!b.parked) { engine.world.removeBody(b.body); }
    const s = spread();
    const aimL = new THREE.Vector3(gauss() * s * (TZ - CZ), TY + gauss() * s * (TZ - CZ), TZ);
    const startL = new THREE.Vector3(0, 0.95, CZ + 1.4);
    const T = 0.85;
    const vL = new THREE.Vector3((aimL.x - startL.x) / T, (aimL.y - startL.y + 0.5 * 9.82 * T * T) / T, (aimL.z - startL.z) / T);
    // rotate barrel toward aim
    pivot.rotation.set(-Math.atan2(vL.y, vL.z), Math.atan2(vL.x, vL.z), 0, 'YXZ');
    const p = f.toWorld(startL.x, startL.y, startL.z);
    const vW = vL.clone().applyQuaternion(f.q);
    b.body.position.set(p.x, p.y, p.z);
    b.body.velocity.set(vW.x, vW.y, vW.z);
    b.body.angularVelocity.setZero();
    engine.world.addBody(b.body);
    b.parked = false; b.mesh.visible = true;
    b.body.wakeUp();
    flying.push(b);
    recoil = 0.25;
  }
  function gauss() { return Math.random() + Math.random() + Math.random() - 1.5; }
  let recoil = 0;
  ctx.button('FIRE! 💥', 2.2, CZ - 0.6, fire, { color: def.color });

  engine.onUpdate((dt) => {
    recoil = Math.max(0, recoil - dt);
    pivot.position.z = -recoil * 0.8;
    for (let i = flying.length - 1; i >= 0; i--) {
      const b = flying[i];
      const l = f.toLocal(new THREE.Vector3().copy(b.body.position));
      if (l.z > TZ - 0.35) {
        const dx = l.x, dy = l.y - TY;
        const d = Math.hypot(dx, dy);
        let result;
        if (d < 0.3) { result = '🎯 BULLSEYE! A perfect answer!'; if (!hitBull) { hitBull = true; ui.award(def.id, 'exp'); } }
        else if (d < 0.8) result = 'Close! A good answer, not quite perfect.';
        else if (d < TR) result = 'On the board, but a so-so answer.';
        else result = 'Missed! A vague prompt = a random answer.';
        lastResult = result;
        ui.toast(result, d < 0.3);
        draw();
        if (d < TR) {
          const sp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: d < 0.3 ? 0x1fa463 : 0x1d2330 }));
          sp.rotation.y = Math.PI;
          f.add(sp, dx, TY + dy, TZ - 0.01 - splats.length * 0.0005);
          splats.push(sp);
          if (splats.length > 20) f.group.remove(splats.shift());
        }
        flying.splice(i, 1);
      } else if (l.y < 0.3 || l.z < CZ - 2) {
        flying.splice(i, 1);
        lastResult = 'Missed! A vague prompt = a random answer.';
        draw();
      }
    }
  });
}
