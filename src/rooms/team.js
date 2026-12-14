// Room 6 — Team HQ: one worker vs a boss + parallel helpers carrying crates to a truck.
import { THREE, CANNON, mat } from '../engine.js';
import { makeRobot, labelSprite } from './common.js';

const CRATES = 6;
const SPEED = 3.4;

function makeTruck(color) {
  const g = new THREE.Group();
  const bodyM = mat(color, { rough: 0.4, metal: 0.3 });
  const dark = mat(0x2b3345, { rough: 0.5 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 1.2), bodyM);
  cab.position.set(0, 1.25, 1.6);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 0.05), mat(0x9fd3ff, { rough: 0.1, metal: 0.5 }));
  win.position.set(0, 1.55, 1.0 - 0.01);
  g.add(cab, win);
  for (const [x, z] of [[-1.1, 1.5], [1.1, 1.5], [-1.1, -0.8], [1.1, -0.8]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 20), dark);
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.4, z);
    g.add(w);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function buildTeam(ctx) {
  const { f, engine, ui, def } = ctx;
  const PZ = 1.6, TZ = 7.6;       // pile z, truck bed z
  const lanes = [
    { x: -4.2, name: 'Solo worker', color: 0x8a93a6 },
    { x: 3.6, name: 'Boss + helpers', color: 0x00a7c4 },
  ];
  const crateGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
  const crateM = new THREE.MeshStandardMaterial({ color: 0xc89a5f, roughness: 0.8 });
  let helpers = 4;

  // lane stripes, piles, trucks
  lanes.forEach((L, li) => {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.2), mat(li ? 0xd7f0f4 : 0xe6e8ee, { rough: 0.7 }));
    stripe.rotation.x = -Math.PI / 2;
    f.add(stripe, L.x, 0.02, 4.6);
    const tl = labelSprite(li ? '👥 Boss + helpers' : '🧍 One worker alone', { bg: li ? 'rgba(0,167,196,.95)' : 'rgba(90,100,120,.95)', scale: 0.9 });
    tl.position.set(L.x, 3.4, PZ);
    f.group.add(tl);
    // pallet
    f.box(L.x, 0.06, PZ, 1.6, 0.12, 1.2, mat(0x9a6b43, { rough: 0.7 }), { collide: false });
    L.pile = [];
    for (let k = 0; k < CRATES; k++) {
      const m = new THREE.Mesh(crateGeo, crateM);
      m.castShadow = true;
      f.add(m, L.x - 0.5 + (k % 3) * 0.5, 0.35 + Math.floor(k / 3) * 0.46, PZ);
      L.pile.push(m);
    }
    // truck: bed is a physics tray
    const truck = makeTruck(li ? 0x00a7c4 : 0x8a93a6);
    f.add(truck, L.x, 0, TZ);
    const bedM = mat(0x5b4a3a, { rough: 0.8 });
    f.box(L.x, 0.85, TZ - 0.3, 2.4, 0.1, 2.2, bedM);
    f.box(L.x - 1.15, 1.1, TZ - 0.3, 0.1, 0.5, 2.2, bedM);
    f.box(L.x + 1.15, 1.1, TZ - 0.3, 0.1, 0.5, 2.2, bedM);
    f.box(L.x, 1.1, TZ - 1.35, 2.4, 0.5, 0.1, bedM);
    f.box(L.x, 1.1, TZ + 0.75, 2.4, 0.5, 0.1, bedM);
    f.box(L.x, 0.4, TZ - 0.3, 2.2, 0.8, 2.0, mat(0x2b3345), { collide: true, cast: false });
    L.delivered = [];
  });
  // boss robot for lane B
  const boss = makeRobot(0xffc53d, 1.25);
  f.add(boss, lanes[1].x + 2.1, 0, PZ - 0.6);
  boss.rotation.y = -Math.PI / 4;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 5), mat(0xffc53d, { metal: 0.8, rough: 0.2 }));
  crown.position.set(0, 2.1, 0);
  boss.add(crown);
  const bl = labelSprite('👑 Boss (orchestrator)', { bg: 'rgba(242,161,0,.95)', scale: 0.7 });
  bl.position.set(lanes[1].x + 2.1, 3.0, PZ - 0.6);
  f.group.add(bl);

  // workers
  const pool = [];
  function makeWorker(color) {
    const r = makeRobot(color, 0.7);
    f.group.add(r);
    const carry = new THREE.Mesh(crateGeo, crateM);
    carry.position.set(0, 1.25, 0.35);
    carry.visible = false;
    r.add(carry);
    const w = { r, carry, state: 'idle', pos: new THREE.Vector3(), target: null, wait: 0 };
    pool.push(w);
    return w;
  }
  const solo = [makeWorker(0x8a93a6)];
  const team = Array.from({ length: 6 }, () => makeWorker(0x00a7c4));
  function place() {
    solo[0].pos.set(lanes[0].x, 0, PZ - 1.2);
    team.forEach((w, i) => {
      w.r.visible = i < helpers;
      w.pos.set(lanes[1].x - 1.2 + (i % 3) * 1.2, 0, PZ - 1.2 - Math.floor(i / 3) * 0.8);
    });
    for (const w of pool) { w.state = 'idle'; w.carry.visible = false; w.r.position.copy(w.pos); }
  }
  place();

  // scoreboard
  const scr = ctx.screen(4.6, 2.2, 0, 3.4, 10.7, Math.PI);
  let race = null;
  let times = [null, null];
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'center';
      g.fillStyle = '#fff'; g.font = '900 44px Nunito, system-ui';
      g.fillText('Crate Race', w / 2, 60);
      [0, 1].forEach(li => {
        const x = li ? w * 0.25 : w * 0.75;   // matches the lanes as seen from the door
        g.fillStyle = li ? '#7fe3f3' : '#c6ccd8'; g.font = '800 30px Nunito, system-ui';
        g.fillText(li ? `Boss + ${helpers} helper${helpers > 1 ? 's' : ''}` : 'One worker', x, 130);
        const tm = times[li] ?? (race ? race.t : 0);
        g.fillStyle = '#fff'; g.font = '900 64px Nunito, system-ui';
        g.fillText(`${tm.toFixed(1)}s`, x, 215);
        g.font = '700 26px Nunito, system-ui';
        g.fillText(`${lanes[li].delivered.length}/${CRATES} crates`, x, 260);
      });
      if (times[0] && times[1]) {
        g.fillStyle = '#6fe3a1'; g.font = '800 30px Nunito, system-ui';
        g.fillText(`The team was ${(times[0] / times[1]).toFixed(1)}× faster working in parallel!`, w / 2, h - 30);
      }
    });
  }
  draw();

  function resetRace() {
    lanes.forEach(L => {
      L.pile.forEach(m => (m.visible = true));
      L.left = CRATES;
      L.delivered.forEach(d => { engine.world.removeBody(d.body); engine.scene.remove(d.mesh); engine.unsync(d.body); });
      L.delivered = [];
    });
    times = [null, null];
    place();
  }
  resetRace();

  const lever = ctx.button(`Helpers: ${helpers}`, -1.3, -0.6, () => {
    if (race) return;
    helpers = helpers % 6 + 1;
    lever.setLabel(`Helpers: ${helpers}`);
    resetRace(); draw();
  }, { color: '#ffb000' });
  ctx.button('RACE! 🏁', 1.3, -0.6, () => {
    if (race) return;
    resetRace();
    race = { t: 0 };
    for (const w of [...solo, ...team.slice(0, helpers)]) w.state = 'toPile';
    ui.toast('The boss splits the job: each helper grabs crates at the same time!');
  }, { color: def.color });

  function deliver(li) {
    const L = lanes[li];
    const m = new THREE.Mesh(crateGeo, crateM);
    const o = f.dynamic(m, new CANNON.Box(new CANNON.Vec3(0.225, 0.225, 0.225)), 1, L.x + (Math.random() - 0.5) * 1.4, 1.9, TZ - 0.3 + (Math.random() - 0.5) * 1.2);
    o.body.angularVelocity.set(Math.random(), Math.random(), Math.random());
    L.delivered.push(o);
    if (L.delivered.length === CRATES && race) {
      times[li] = race.t;
      if (times[0] !== null && times[1] !== null) {
        race = null;
        ui.award(def.id, 'exp');
        ui.toast(`Parallel teamwork was ${(times[0] / times[1]).toFixed(1)}× faster!`, true, 4500);
      }
    }
    draw();
  }

  engine.onUpdate((dt, t) => {
    if (race) race.t += dt;
    lanes.forEach((L, li) => {
      const ws = li === 0 ? solo : team.slice(0, helpers);
      ws.forEach((w, wi) => {
        const pilePos = new THREE.Vector3(L.x - 0.5 + (wi % 3) * 0.5, 0, PZ - 0.75);
        const truckPos = new THREE.Vector3(L.x - 0.6 + (wi % 3) * 0.6, 0, TZ - 1.9);
        if (w.state === 'toPile') {
          if (L.left <= 0) { w.state = 'idle'; return; }
          w.target = pilePos;
          if (moveTo(w, dt)) {
            L.left--;
            const top = L.pile.filter(m => m.visible).pop();
            if (top) top.visible = false;
            w.carry.visible = true;
            w.state = 'toTruck';
          }
        } else if (w.state === 'toTruck') {
          w.target = truckPos;
          if (moveTo(w, dt)) { w.carry.visible = false; deliver(li); w.state = 'toPile'; }
        }
        w.r.position.set(w.pos.x, w.state === 'idle' ? 0 : Math.abs(Math.sin(t * 10 + wi)) * 0.05, w.pos.z);
      });
    });
    drawT -= dt;
    if (race && drawT <= 0) { draw(); drawT = 0.1; }
  });
  let drawT = 0;
  function moveTo(w, dt) {
    const d = w.target.clone().sub(w.pos);
    const dist = d.length();
    if (dist < 0.05) return true;
    w.r.rotation.y = Math.atan2(d.x, d.z);
    w.pos.add(d.clampLength(0, SPEED * dt));
    return false;
  }
}
