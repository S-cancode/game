// Room 12 — Builder Studio: plan vs no-plan towers on shake tables, plus git-style save points.
import { THREE, CANNON, mat, resetBody } from '../engine.js';
import { labelSprite } from './common.js';

export function buildStudio(ctx) {
  const { f, engine, ui, def } = ctx;
  const PZ = 5.6, S = 0.4;
  const sides = [
    { key: 'noplan', x: -3.2, label: '😵 Built with NO plan', color: 0xe0483e },
    { key: 'plan', x: 3.2, label: '📐 Built WITH a plan', color: 0x0b8a7a },
  ];
  const blockGeo = new THREE.BoxGeometry(S, S, S);
  const blockShape = new CANNON.Box(new CANNON.Vec3(S / 2, S / 2, S / 2));
  const palette = [0xff7a3d, 0xffc53d, 0x2f7bf6, 0x1fa463, 0x7c4dff, 0xe0483e];

  // plan layout: 3x3, 2x2, 1
  const planSlots = [];
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) planSlots.push([x * 0.42, 0, z * 0.42]);
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) planSlots.push([x * 0.42, 1, z * 0.42]);
  planSlots.push([0, 2, 0]);
  const TOP = 0.36;

  sides.forEach(s => {
    // kinematic shake table
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 2.4), mat(0x39404f, { rough: 0.5, metal: 0.3 }));
    mesh.castShadow = mesh.receiveShadow = true;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.06, 2.46), mat(s.color, { rough: 0.4 }));
    edge.position.y = 0.16;
    mesh.add(edge);
    engine.scene.add(mesh);
    const body = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
    body.addShape(new CANNON.Box(new CANNON.Vec3(1.2, 0.18, 1.2)));
    const p = f.toWorld(s.x, 0.18, PZ);
    body.position.set(p.x, p.y, p.z);
    const q = f.worldQuat(); body.quaternion.set(q.x, q.y, q.z, q.w);
    engine.world.addBody(body);
    engine.sync(mesh, body);
    s.table = body; s.home = body.position.clone();
    s.blocks = [];
    const l = labelSprite(s.label, { bg: s.key === 'plan' ? 'rgba(11,138,122,.95)' : 'rgba(224,72,62,.95)', scale: 0.85 });
    l.position.set(s.x, 3.2, PZ);
    f.group.add(l);
  });

  function clear(s) {
    s.blocks.forEach(o => { if (ui.player?.held?.body === o.body) ui.player.drop(); engine.world.removeBody(o.body); engine.scene.remove(o.mesh); engine.unsync(o.body); engine.removeInteractable(o.mesh); });
    s.blocks = [];
  }
  function spawnBlock(s, lx, ly, lz, rot) {
    const m = new THREE.Mesh(blockGeo, mat(palette[s.blocks.length % palette.length], { rough: 0.45 }));
    const o = f.dynamic(m, blockShape, 0.6, lx, ly, lz, { rot, sleep: true });
    m.userData.grab = true; m.userData.label = 'Grab block';
    engine.addInteractable(m);
    s.blocks.push(o);
    return o;
  }
  let building = null;
  function build(key) {
    if (building || quake) return;
    const s = sides.find(s => s.key === key);
    clear(s);
    building = { s, i: 0, t: 0 };
    ui.toast(key === 'plan' ? '📐 Following the blueprint, block by block…' : '😵 No plan: just piling blocks on and hoping…');
  }

  // blueprint screen
  const scr = ctx.screen(3.6, 2.2, 0, 3.2, 10.7, Math.PI);
  let save = null, status = 'Build both towers, make a save point, then shake!';
  let survivors = [null, null];
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#9fe8ff'; g.font = '900 38px Nunito, system-ui';
      g.fillText('📐 Blueprint (the plan)', 28, 54);
      // tiny isometric-ish plan
      const ox = 60, oy = 250;
      [[3, 0], [2, 1], [1, 2]].forEach(([n, lvl]) => {
        for (let k = 0; k < n; k++) {
          g.fillStyle = ['#ff7a3d', '#2f7bf6', '#1fa463'][lvl];
          g.fillRect(ox + k * 52 + lvl * 26, oy - lvl * 52, 48, 48);
        }
      });
      g.fillStyle = '#fff'; g.font = '700 28px Nunito, system-ui';
      g.fillText('3×3 base · 2×2 middle · 1 top', 270, 150);
      g.fillStyle = save ? '#6fe3a1' : '#c6ccd8';
      g.fillText(`💾 Save point: ${save ? 'saved ✓' : 'none yet'}`, 270, 200);
      g.fillStyle = '#fff';
      if (survivors[0] !== null) g.fillText(`After shake: no-plan ${survivors[0]}/14 · plan ${survivors[1]}/14`, 270, 250);
      g.fillStyle = '#ffd98a'; g.font = '700 26px Nunito, system-ui';
      let line = '', y = h - 60;
      for (const wd of status.split(' ')) {
        if (g.measureText(line + wd).width > w - 56) { g.fillText(line, 28, y); line = ''; y += 32; }
        line += wd + ' ';
      }
      g.fillText(line, 28, y);
    });
  }
  draw();

  ctx.button('Build: no plan', -3.2, PZ - 2.6, () => build('noplan'), { color: '#e0483e' });
  ctx.button('Build: with plan', 3.2, PZ - 2.6, () => build('plan'), { color: def.color });
  let quake = null, loadedAfterQuake = false, quakeHappened = false;
  ctx.button('EARTHQUAKE! 🌋', 0, PZ - 2.6, () => {
    if (quake || building) return;
    quake = { t: 0 };
    ui.toast('Testing time! Shaking both buildings…');
  }, { color: '#ff7a3d' });
  ctx.button('💾 Save point', -1.6, PZ - 4.2, () => {
    save = sides.map(s => s.blocks.map(o => ({ o, p: o.body.position.clone(), q: o.body.quaternion.clone() })));
    status = 'Save point made! Now shake things up. You can always go back.';
    ui.toast('💾 Saved! Like "git commit": a checkpoint you can return to.');
    draw();
  }, { color: '#2f7bf6' });
  ctx.button('⏪ Load save', 1.6, PZ - 4.2, () => {
    if (!save) { ui.toast('No save point yet! Press 💾 Save point first.'); return; }
    save.flat().forEach(({ o, p, q }) => { if (sides.some(s => s.blocks.includes(o))) { resetBody(o.body, p, q); o.body.sleep(); } });
    status = 'Back to the save point! Everything is exactly how it was.';
    if (quakeHappened) loadedAfterQuake = true;
    draw();
    if (loadedAfterQuake) { ui.award(def.id, 'exp'); ui.toast('⏪ Restored! Save points let you try risky changes without fear.', true, 4500); }
  }, { color: '#7c4dff' });

  engine.onUpdate((dt) => {
    if (building) {
      building.t += dt;
      const { s } = building;
      if (building.t > 0.18) {
        building.t = 0;
        const i = building.i++;
        if (s.key === 'plan') {
          const [x, lvl, z] = planSlots[i];
          const o = spawnBlock(s, s.x + x, TOP + S / 2 + lvl * S + 0.01, PZ + z);
          o.body.wakeUp();
        } else {
          const o = spawnBlock(s, s.x + (Math.random() - 0.5) * 0.7, 2.4 + Math.random() * 0.8, PZ + (Math.random() - 0.5) * 0.7, new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
          o.body.wakeUp();
        }
        if (building.i >= 14) building = null;
      }
    }
    if (quake) {
      quake.t += dt;
      const w = Math.PI * 2 * 3.2, A = 0.07;
      const v = quake.t < 3 ? A * w * Math.cos(w * quake.t) : 0;
      const dir = f.toWorld(1, 0, 0).sub(f.origin).normalize();
      sides.forEach(s => { s.table.velocity.set(dir.x * v, 0, dir.z * v); s.blocks.forEach(o => o.body.wakeUp()); });
      if (quake.t >= 3) {
        sides.forEach(s => { s.table.velocity.setZero(); s.table.position.copy(s.home); });
        if (quake.t > 4.5) {
          survivors = sides.map(s => s.blocks.filter(o => {
            const l = f.toLocal(new THREE.Vector3().copy(o.body.position));
            return l.y > TOP && Math.abs(l.x - s.x) < 1.25 && Math.abs(l.z - PZ) < 1.25;
          }).length);
          quakeHappened = true;
          status = survivors[1] >= survivors[0]
            ? 'The planned tower held up better! Something broke? Press ⏪ Load save to go back.'
            : 'Wow, lucky pile! Plans still win most of the time. Try ⏪ Load save.';
          draw();
          quake = null;
        }
      }
    }
  });
}
