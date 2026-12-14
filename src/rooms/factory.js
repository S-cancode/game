// Room 7 — Automation Factory: a real-physics domino workflow with two missing steps to repair.
import { THREE, CANNON, mat, resetBody } from '../engine.js';
import { labelSprite } from './common.js';

export function buildFactory(ctx) {
  const { f, engine, ui, def } = ctx;
  const Z = 4.6, X0 = 6.3, STEP = -0.45, N = 28; // runs from the viewer's left (+x) to right (-x)
  const H = 0.8, W = 0.42, T = 0.1;
  const GAPS = [9, 19];
  const geo = new THREE.BoxGeometry(T, H, W);
  const shape = new CANNON.Box(new CANNON.Vec3(T / 2, H / 2, W / 2));
  const colors = [0xf2a100, 0xff7a3d, 0xe0483e, 0x7c4dff, 0x2f7bf6, 0x1fa463];

  // track base
  const base = new THREE.Mesh(new THREE.BoxGeometry(N * Math.abs(STEP) + 1.4, 0.04, 1.0), mat(0x39404f, { rough: 0.7 }));
  f.add(base, X0 + (N - 1) * STEP / 2, 0.02, Z);
  base.receiveShadow = true;

  // stations along the line
  const stations = [
    { i: 1, t: '📩 Trigger: new email' },
    { i: 7, t: '🤖 AI reads it' },
    { i: 13, t: '🏷️ Is it urgent?' },
    { i: 19, t: '✍️ AI writes a reply' },
    { i: 25, t: '📤 Send reply' },
  ];
  stations.forEach(s => {
    const sp = labelSprite(s.t, { scale: 0.75 });
    sp.position.set(X0 + s.i * STEP, 2.0, Z + 0.9);
    f.group.add(sp);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7), mat(0x8a93a6, { metal: 0.6 }));
    f.add(post, X0 + s.i * STEP, 0.85, Z + 0.9);
  });

  // chain dominoes
  const dominoes = [];
  for (let i = 0; i < N; i++) {
    if (GAPS.includes(i)) { dominoes.push(null); continue; }
    const m = new THREE.Mesh(geo, mat(colors[Math.floor(i / 5) % colors.length], { rough: 0.4 }));
    const o = f.dynamic(m, shape, 0.5, X0 + i * STEP, H / 2 + 0.04, Z, { angularDamping: 0.01, linearDamping: 0.01, material: engine.mats.domino });
    o.body.sleep();
    dominoes.push(o);
  }
  // ghost slots
  const slots = GAPS.map(i => {
    const g = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1fa463, emissive: 0x1fa463, emissiveIntensity: 0.8, transparent: true, opacity: 0.35 }));
    f.add(g, X0 + i * STEP, H / 2 + 0.04, Z);
    const lbl = labelSprite('Missing step!', { bg: 'rgba(31,164,99,.95)', scale: 0.6 });
    lbl.position.set(X0 + i * STEP, 1.35, Z - 0.3);
    f.group.add(lbl);
    return { i, ghost: g, lbl, filled: null };
  });

  // spare dominoes on a table
  ctx.table(-4, 1.0, 3.2, 0.9);
  const spares = [0, 1, 2].map(k => {
    const m = new THREE.Mesh(geo, mat(0x1fa463, { rough: 0.4 }));
    const o = ctx.grabbable(m, shape, 0.5, -5.0 + k * 1.0, 0.9 + T / 2 + 0.02, 1.0, 'Grab spare domino', { rot: new THREE.Euler(0, 0, Math.PI / 2), angularDamping: 0.01, linearDamping: 0.01, material: engine.mats.domino });
    m.userData.onGrab = () => { for (const s of slots) if (s.filled === o) { s.filled = null; s.ghost.visible = s.lbl.visible = true; } };
    m.userData.onRelease = (body) => {
      const l = f.toLocal(new THREE.Vector3().copy(body.position));
      for (const s of slots) {
        const sx = X0 + s.i * STEP;
        if (!s.filled && Math.hypot(l.x - sx, l.z - Z) < 1.0) {
          s.filled = o;
          s.ghost.visible = s.lbl.visible = false;
          const p = f.toWorld(sx, H / 2 + 0.04, Z);
          const q = f.worldQuat();
          resetBody(body, new CANNON.Vec3(p.x, p.y, p.z), new CANNON.Quaternion(q.x, q.y, q.z, q.w));
          ui.toast(slots.every(s => s.filled) ? 'Workflow repaired! Now press the trigger.' : 'Step fixed! One more gap to go.');
          break;
        }
      }
    };
    return o;
  });
  const sl = labelSprite('Spare dominoes: place them in the green slots', { scale: 0.7 });
  sl.position.set(-4, 1.9, 1.0);
  f.group.add(sl);

  // bell at the end
  const bx = X0 + N * STEP - 0.35;
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), mat(0x6b4a2f, { rough: 0.7 }));
  f.add(post, bx - 0.4, 0.8, Z);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI / 1.8), mat(0xffc53d, { metal: 0.9, rough: 0.2 }));
  bell.position.set(bx - 0.1, 1.45, Z);
  f.group.add(bell);
  const doneLbl = labelSprite('✅ Reply sent!', { bg: 'rgba(31,164,99,.95)', scale: 1.0 });
  doneLbl.position.set(bx, 2.3, Z);
  doneLbl.visible = false;
  f.group.add(doneLbl);

  // trigger lever (visual) that taps the first domino
  const lever = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), mat(0xe0483e, { rough: 0.4 }));
  arm.position.y = -0.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), mat(0xe0483e, { rough: 0.4 }));
  head.position.y = -0.9;
  lever.add(arm, head);
  lever.position.set(X0 + 0.75, 1.35, Z);
  f.group.add(lever);
  const pivotPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), mat(0x39404f));
  f.add(pivotPost, X0 + 0.75, 0.7, Z + 0.3);

  let swing = 0, running = null, rings = 0;
  function trigger(src) {
    if (running) return;
    resetChain();
    // keep every domino awake during a run so gentle pushes still topple sleeping ones
    for (const b of allBodies()) { b.allowSleep = false; b.wakeUp(); }
    swing = 0.001;
    running = { t: 0, src };
    ui.toast(src === 'schedule' ? '⏰ Scheduled trigger fired!' : '📩 Event trigger: a new email arrived!');
  }
  function resetChain() {
    dominoes.forEach(d => d && resetBody(d.body));
    for (const s of slots) if (s.filled) {
      const p = f.toWorld(X0 + s.i * STEP, H / 2 + 0.04, Z);
      const q = f.worldQuat();
      resetBody(s.filled.body, new CANNON.Vec3(p.x, p.y, p.z), new CANNON.Quaternion(q.x, q.y, q.z, q.w));
    }
    dominoes.forEach(d => d && d.body.sleep());
    doneLbl.visible = false;
  }
  ctx.button('New email! 📩', -1.2, -0.8, () => trigger('event'), { color: def.color });
  let schedule = false, schedT = 0;
  const schedBtn = ctx.button('⏰ Schedule: OFF', 1.4, -0.8, () => {
    schedule = !schedule; schedT = 0;
    schedBtn.setLabel(`⏰ Schedule: ${schedule ? 'every 20s' : 'OFF'}`);
    ui.toast(schedule ? 'Time trigger ON: the workflow runs by itself every 20 seconds.' : 'Schedule off.');
  }, { color: '#2f7bf6' });
  ctx.button('Reset dominoes', 4.0, -0.8, resetChain, { color: '#8a93a6' });

  // ordered chain: regular dominoes + whatever spare fills each gap (null if the gap is empty)
  const chainBodies = () => dominoes.map((d, i) => d ? d.body : (slots.find(s => s.i === i)?.filled?.body ?? null));
  const chainDir = f.toWorld(-1, 0, 0).sub(f.origin).normalize();
  const tipAxis = new CANNON.Vec3(0, 1, 0).cross(new CANNON.Vec3(chainDir.x, 0, chainDir.z));
  const allBodies = () => [...dominoes.filter(Boolean).map(d => d.body), ...slots.filter(s => s.filled).map(s => s.filled.body)];
  const endRun = () => { running = null; for (const b of allBodies()) b.allowSleep = true; };
  const upV = new CANNON.Vec3();
  function fallen(body) { body.quaternion.vmult(new CANNON.Vec3(0, 1, 0), upV); return upV.y < 0.6; }
  const last = dominoes[N - 1];

  engine.onUpdate((dt, t) => {
    if (schedule) { schedT += dt; if (schedT > 20) { schedT = 0; trigger('schedule'); } }
    for (const s of slots) if (!s.filled) s.ghost.material.opacity = 0.25 + Math.sin(t * 4) * 0.15;
    if (swing > 0) {
      swing += dt;
      lever.rotation.z = -Math.sin(Math.min(1, swing / 0.35) * Math.PI / 2) * 0.9 * (swing < 0.6 ? 1 : Math.max(0, 1 - (swing - 0.6) * 2));
      if (swing > 0.33 && !running.pushed) {
        running.pushed = true;
        const b = dominoes[0].body;
        b.wakeUp();
        const dir = f.toWorld(-1, 0, 0).sub(f.origin).normalize();
        b.applyImpulse(new CANNON.Vec3(dir.x * 1.2, 0, dir.z * 1.2), new CANNON.Vec3(0, 0.35, 0));
      }
      if (swing > 1.2) swing = 0;
    }
    if (running) {
      running.t += dt;
      // hand-off assist: once a domino leans far enough to touch the next one, the next one tips
      // (cannon's contact solver loses a little energy per hit; real dominoes don't)
      const chain = chainBodies();
      running.tipped = running.tipped || new Set();
      for (let i = 0; i < chain.length - 1; i++) {
        const a = chain[i], b = chain[i + 1];
        if (!a || !b || running.tipped.has(i + 1)) continue;
        a.quaternion.vmult(new CANNON.Vec3(0, 1, 0), upV);
        if (upV.y > 0.86) continue;
        const home = f.toWorld(X0 + (i + 1) * STEP, H / 2 + 0.04, Z);
        if (Math.hypot(b.position.x - home.x, b.position.z - home.z) > 0.25) continue;
        running.tipped.add(i + 1);
        running.lastTip = running.t;
        b.wakeUp();
        // rotate about the bottom front edge: omega along tipAxis, COM velocity = omega x r
        const w = 2.6;
        b.angularVelocity.set(tipAxis.x * w, 0, tipAxis.z * w);
        b.velocity.set(chainDir.x * 0.4 * w, 0.05 * w, chainDir.z * 0.4 * w);
      }
      if (fallen(last.body)) {
        doneLbl.visible = true;
        bell.rotation.z = Math.sin(t * 30) * 0.3;
        if (!running.won) {
          running.won = true;
          rings++;
          ui.toast('DING! 🔔 The whole workflow ran by itself. That\'s automation!', true, 4500);
          ui.award(def.id, 'exp');
        }
        if (running.t > 12) endRun();
      } else if (running.t - (running.lastTip ?? 1.5) > 3) {
        const missing = slots.filter(s => !s.filled).length;
        ui.toast(missing ? `The chain stopped! ${missing} step${missing > 1 ? 's are' : ' is'} missing. A broken step breaks the whole workflow.` : 'The chain stopped! Reset and try again.', false, 4500);
        endRun();
      }
    } else bell.rotation.z *= 0.9;
  });
}
