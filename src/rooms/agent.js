// Room 4 — Agent Loop Arena: a robot runs Think → Act → Check to reach a goal, re-planning around crates.
import { THREE, CANNON, mat, tileTexture } from '../engine.js';
import { makeRobot, labelSprite } from './common.js';

export function buildAgent(ctx) {
  const { f, engine, ui, def } = ctx;
  const GX = 8, GZ = 6, X0 = -4, Z0 = 2;
  const cellC = (i, j) => new THREE.Vector3(X0 + 0.5 + i, 0, Z0 + 0.5 + j);
  const start = [0, 0], goal = [7, 5];
  const walls = [[2, 0], [2, 1], [2, 2], [2, 3], [5, 2], [5, 3], [5, 4], [5, 5], [4, 5]];
  const isWall = (i, j) => walls.some(w => w[0] === i && w[1] === j);

  // arena floor + border
  const gt = tileTexture('#dfe8f5', '#9fb4d6', 8);
  const gtex = gt.clone(); gtex.needsUpdate = true; gtex.repeat.set(1, GZ / GX);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GX, GZ), new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  f.add(floor, 0, 0.02, Z0 + GZ / 2);
  floor.receiveShadow = true;
  const bm = mat(def.color, { rough: 0.5 });
  f.box(0, 0.2, Z0 - 0.05, GX + 0.2, 0.4, 0.1, bm);
  f.box(0, 0.2, Z0 + GZ + 0.05, GX + 0.2, 0.4, 0.1, bm);
  f.box(X0 - 0.05, 0.2, Z0 + GZ / 2, 0.1, 0.4, GZ, bm);
  f.box(-X0 + 0.05, 0.2, Z0 + GZ / 2, 0.1, 0.4, GZ, bm);
  const wm = mat(0x5b6a88, { rough: 0.6 });
  for (const [i, j] of walls) { const c = cellC(i, j); f.box(c.x, 0.4, c.z, 0.98, 0.8, 0.98, wm); }
  // goal pad
  const gc = cellC(...goal);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32), new THREE.MeshStandardMaterial({ color: 0x1fa463, emissive: 0x1fa463, emissiveIntensity: 0.6 }));
  f.add(pad, gc.x, 0.04, gc.z);
  const flag = labelSprite('🏁 Goal', { bg: 'rgba(31,164,99,.95)', scale: 0.8 });
  flag.position.set(gc.x, 1.2, gc.z);
  f.group.add(flag);

  // robot (kinematic so it bumps the player)
  const robot = makeRobot(def.color, 0.75);
  f.group.add(robot);
  const rBody = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  rBody.addShape(new CANNON.Cylinder(0.3, 0.3, 1.3, 12));
  engine.world.addBody(rBody);
  const bubble = labelSprite('Ready!', { scale: 0.7 });
  f.group.add(bubble);
  let bubbleText = '';
  function say(t) {
    if (t === bubbleText) return;
    bubbleText = t;
    const s = labelSprite(t, { scale: 0.7 });
    bubble.material.map.dispose();
    bubble.material.map = s.material.map;
    bubble.scale.copy(s.scale);
  }

  // crates the player can use to block the robot
  const crateM = new THREE.MeshStandardMaterial({ color: 0xc89a5f, roughness: 0.8 });
  const crates = [];
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), crateM);
    crates.push(ctx.grabbable(m, new CANNON.Box(new CANNON.Vec3(0.4, 0.4, 0.4)), 3, -6.8, 0.4, 3 + k * 1.3, 'Grab crate (block the robot!)'));
  }
  const cl = labelSprite('Crates: drop them in the robot\'s way', { scale: 0.7 });
  cl.position.set(-6.8, 1.6, 4.3);
  f.group.add(cl);
  function crateCells() {
    const set = new Set();
    for (const c of crates) {
      const l = f.toLocal(new THREE.Vector3().copy(c.body.position));
      const i = Math.floor(l.x - X0), j = Math.floor(l.z - Z0);
      if (i >= 0 && i < GX && j >= 0 && j < GZ && l.y < 1.2) set.add(i + ',' + j);
    }
    return set;
  }
  function bfs(from) {
    const blocked = crateCells();
    const key = (a) => a[0] + ',' + a[1];
    const prev = new Map([[key(from), null]]);
    const q = [from];
    while (q.length) {
      const c = q.shift();
      if (c[0] === goal[0] && c[1] === goal[1]) {
        const path = [];
        let k = key(c);
        while (k) { path.unshift(k.split(',').map(Number)); k = prev.get(k); }
        return path.slice(1);
      }
      for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const n = [c[0] + di, c[1] + dj];
        if (n[0] < 0 || n[0] >= GX || n[1] < 0 || n[1] >= GZ) continue;
        if (isWall(...n) || blocked.has(key(n)) || prev.has(key(n))) continue;
        prev.set(key(n), key(c));
        q.push(n);
      }
    }
    return null;
  }

  // loop screen on the back wall
  const scr = ctx.screen(4.4, 2.4, 0, 3.0, 10.7, Math.PI);
  const phases = ['THINK', 'ACT', 'CHECK'];
  let phase = -1, steps = 0, replans = 0, note = 'Press "Start agent"';
  function draw() {
    scr.draw((g, w, h) => {
      const cx = w * 0.3, cy = h * 0.52, R = h * 0.3;
      g.lineWidth = 10; g.strokeStyle = '#39404f';
      g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      phases.forEach((p, i) => {
        const a = -Math.PI / 2 + i * (Math.PI * 2 / 3);
        const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        g.fillStyle = i === phase ? ['#ffb000', '#2f7bf6', '#1fa463'][i] : '#39404f';
        g.beginPath(); g.arc(x, y, 62, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.font = '900 30px Nunito, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(p, x, y);
      });
      g.fillStyle = '#9fb4d6'; g.font = '800 26px Nunito, system-ui';
      g.fillText('↻ loop until done', cx, cy);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = '#fff'; g.font = '900 40px Nunito, system-ui';
      g.fillText('The Agent Loop', w * 0.58, 70);
      g.font = '700 30px Nunito, system-ui';
      g.fillText(`Steps taken: ${steps}`, w * 0.58, 130);
      g.fillText(`Re-plans: ${replans}`, w * 0.58, 175);
      g.fillStyle = '#ffd98a';
      const words = note.split(' ');
      let line = '', y = 240;
      for (const wd of words) {
        if (g.measureText(line + wd).width > w * 0.4) { g.fillText(line, w * 0.58, y); line = ''; y += 38; }
        line += wd + ' ';
      }
      g.fillText(line, w * 0.58, y);
    });
  }
  draw();

  let cell = [...start];
  let pos = cellC(...start);
  let target = pos.clone();
  let plan = null;
  let running = false, t = 0;
  let heading = 0;
  function reset() {
    running = false; phase = -1; steps = 0; replans = 0;
    cell = [...start]; pos = cellC(...start); target = pos.clone(); plan = null;
    note = 'Press "Start agent"'; say('Ready!');
    draw();
  }
  ctx.button('Start agent', -1.5, -0.4, () => { if (!running) { if (cell[0] === goal[0] && cell[1] === goal[1]) reset(); running = true; phase = 0; t = 0; } }, { color: def.color });
  ctx.button('Reset robot', 1.5, -0.4, reset, { color: '#8a93a6' });

  engine.onUpdate((dt, time) => {
    // move toward target smoothly
    const d = target.clone().sub(pos);
    if (d.length() > 0.001) {
      heading = Math.atan2(d.x, d.z);
      pos.add(d.clampLength(0, dt * 2.2));
    }
    robot.position.set(pos.x, Math.abs(Math.sin(time * 8)) * (running ? 0.03 : 0), pos.z);
    robot.rotation.y += ((heading - robot.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 8);
    const wp = f.toWorld(pos.x, 0.65, pos.z);
    rBody.position.set(wp.x, wp.y, wp.z);
    bubble.position.set(pos.x, 1.75, pos.z);
    robot.setGlow(phase === 0 ? 0xffb000 : phase === 1 ? 0x2f7bf6 : phase === 2 ? 0x1fa463 : 0x888888);

    if (!running) return;
    t += dt;
    if (phase === 0 && t > 0.4) {                    // THINK: plan route
      const newPlan = bfs(cell);
      if (!newPlan) { note = 'THINK: I\'m stuck! Every path is blocked. Move a crate?'; say('Stuck! 🤔'); t = 0; draw(); return; }
      if (plan && (newPlan.length !== plan.length || newPlan.some((c, i) => plan[i] && (c[0] !== plan[i][0] || c[1] !== plan[i][1])))) {
        replans++;
        note = 'THINK: Something changed! Making a new plan.';
        say('New plan! 💡');
      } else {
        note = `THINK: My plan has ${newPlan.length} steps to the goal.`;
        say(`Plan: ${newPlan.length} steps`);
      }
      plan = newPlan;
      phase = 1; t = 0; draw();
    } else if (phase === 1 && t > 0.25) {             // ACT: take one step
      const next = plan[0];
      if (crateCells().has(next[0] + ',' + next[1])) { note = 'ACT: Oops, blocked!'; phase = 2; t = 0; draw(); return; }
      cell = next;
      target = cellC(...next);
      steps++;
      note = 'ACT: Moving one step.';
      say('Moving…');
      phase = 2; t = 0; draw();
    } else if (phase === 2 && t > 0.35) {            // CHECK: look at the result
      if (cell[0] === goal[0] && cell[1] === goal[1]) {
        running = false; phase = 2;
        note = `CHECK: I reached the goal in ${steps} steps with ${replans} re-plans. Done! ✅`;
        say('Done! ✅');
        ui.toast(replans ? 'The agent re-planned around your crate and still got there!' : 'Goal reached! Now try blocking the path with a crate.', true, 4500);
        ui.award(def.id, 'exp');
      } else {
        note = 'CHECK: Not there yet. Loop again!';
        say('Checking…');
        plan = plan.slice(1);
        phase = 0;
      }
      t = 0; draw();
    }
  });
}
