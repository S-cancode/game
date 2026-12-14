// Room 11 — Safety Lane: bowl a wobbly "AI ball". Guardrails keep it on track toward the goal pins.
import { THREE, CANNON, mat, woodTexture, resetBody } from '../engine.js';
import { labelSprite } from './common.js';

export function buildSafety(ctx) {
  const { f, engine, ui, def } = ctx;
  const Z0 = -1.6, Z1 = 9.6, LW = 1.3, LY = 0.08;
  const len = Z1 - Z0, zc = (Z0 + Z1) / 2;

  // lane + gutters
  const laneTex = woodTexture('#d9b07a').clone();
  laneTex.needsUpdate = true;
  laneTex.repeat.set(1, len / 2);
  laneTex.rotation = Math.PI / 2;
  const laneM = new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.25, metalness: 0.05 });
  // oiled lane (slippery) + dry pin deck (grippy) so pins topple instead of sliding
  const DECK = 2.2;
  f.box(0, LY / 2, (Z0 + Z1 - DECK) / 2, LW, LY, len - DECK, laneM, { phys: engine.mats.slippery });
  f.box(0, LY / 2, Z1 - DECK / 2, LW, LY, DECK, laneM);
  const gutM = mat(0x39404f, { rough: 0.4, metal: 0.4 });
  f.box(-LW / 2 - 0.2, 0.01, zc, 0.4, 0.02, len, gutM, { collide: false });
  f.box(LW / 2 + 0.2, 0.01, zc, 0.4, 0.02, len, gutM, { collide: false });
  f.box(-LW / 2 - 0.45, 0.25, zc, 0.1, 0.5, len, gutM);
  f.box(LW / 2 + 0.45, 0.25, zc, 0.1, 0.5, len, gutM);
  f.box(0, 0.5, Z1 + 0.4, LW + 1.0, 1.0, 0.2, gutM);                 // back stop
  // arrows on the lane
  for (let k = -2; k <= 2; k++) {
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 3), mat(0x7a4b20));
    a.rotation.x = Math.PI / 2;
    f.add(a, k * 0.2, LY + 0.005, Z0 + 3 + Math.abs(k) * 0.2);
  }
  const gl = labelSprite('🎯 Goal: do what the human asked', { bg: 'rgba(90,107,134,.95)', scale: 0.8 });
  gl.position.set(0, 2.1, Z1 - 1.2);
  f.group.add(gl);
  const gtl = labelSprite('⚠️ Gutter = AI goes off-track', { bg: 'rgba(224,72,62,.95)', scale: 0.6 });
  gtl.position.set(-LW / 2 - 0.9, 1.1, zc);
  f.group.add(gtl);

  // guardrails (bumpers) that rise and sink
  const railM = new THREE.MeshStandardMaterial({ color: 0x1fa463, emissive: 0x1fa463, emissiveIntensity: 0.3, roughness: 0.4 });
  const rails = [-1, 1].map(s => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, len - 0.4), railM);
    m.castShadow = true;
    f.add(m, s * (LW / 2 + 0.06), -0.3, zc);
    const b = new CANNON.Body({ mass: 0, material: engine.mats.bouncy });
    b.addShape(new CANNON.Box(new CANNON.Vec3(0.06, 0.15, (len - 0.4) / 2)));
    const q = f.worldQuat(); b.quaternion.set(q.x, q.y, q.z, q.w);
    engine.world.addBody(b);
    return { m, b, s };
  });
  let railsUp = false, railY = -0.3;
  function placeRails() {
    for (const r of rails) {
      r.m.position.y = railY;
      const p = f.toWorld(r.s * (LW / 2 + 0.06), railY, zc);
      r.b.position.set(p.x, p.y, p.z);
      r.b.aabbNeedsUpdate = true;
    }
  }
  placeRails();

  // pins
  const pinGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0.09, 0.12), new THREE.Vector2(0.1, 0.22),
    new THREE.Vector2(0.06, 0.38), new THREE.Vector2(0.045, 0.45), new THREE.Vector2(0.06, 0.53), new THREE.Vector2(0.04, 0.6), new THREE.Vector2(0, 0.61),
  ], 20);
  pinGeo.translate(0, -0.3, 0);
  const pinM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const pins = [];
  const rows = [[0], [-0.15, 0.15], [-0.3, 0, 0.3], [-0.45, -0.15, 0.15, 0.45]];
  rows.forEach((row, r) => row.forEach(x => {
    const m = new THREE.Mesh(pinGeo, pinM);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 16), mat(0xe0483e));
    stripe.position.y = 0.14;
    m.add(stripe);
    const o = f.dynamic(m, new CANNON.Cylinder(0.07, 0.09, 0.6, 12), 0.8, x, LY + 0.305, Z1 - 1.3 + r * 0.26);
    o.body.sleep();
    pins.push(o);
  }));

  // the AI ball
  const ballM = new THREE.MeshStandardMaterial({ color: 0x2f5bd6, roughness: 0.15, metalness: 0.2 });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), ballM);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
  face.position.z = 0.2; ballMesh.add(face);
  const ball = ctx.grabbable(ballMesh, new CANNON.Sphere(0.2), 5, 0, LY + 0.25, Z0 + 0.4, 'Grab the AI ball', { linearDamping: 0.03, angularDamping: 0.05 });
  const bl = labelSprite('🤖 AI ball', { scale: 0.6 });
  f.group.add(bl);

  const scr = ctx.screen(3.4, 2.0, -4.8, 2.4, 7.0, Math.PI * 0.72);
  let result = 'Press "Bowl!" to send the AI to do its job.';
  let best = 0;
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#fff'; g.font = '900 40px Nunito, system-ui';
      g.fillText('Safety Lane', 28, 56);
      g.font = '700 30px Nunito, system-ui';
      g.fillStyle = railsUp ? '#6fe3a1' : '#ff9a8a';
      g.fillText(`Guardrails: ${railsUp ? 'ON 🛡️' : 'OFF'}`, 28, 110);
      g.fillStyle = '#fff';
      g.fillText(`Best with guardrails: ${best}/10 pins`, 28, 156);
      g.fillStyle = '#ffd98a'; g.font = '700 28px Nunito, system-ui';
      let line = '', y = 222;
      for (const wd of result.split(' ')) {
        if (g.measureText(line + wd).width > w - 56) { g.fillText(line, 28, y); line = ''; y += 36; }
        line += wd + ' ';
      }
      g.fillText(line, 28, y);
    });
  }
  draw();

  let roll = null;
  function bowl() {
    if (roll) return;
    resetPins();
    pinsAwake(true);
    const p = f.toWorld(0, LY + 0.22, Z0 + 0.4);
    resetBody(ball.body, new CANNON.Vec3(p.x, p.y, p.z));
    const dir = f.toWorld(0, 0, 1).sub(f.origin).normalize();
    const speed = 11;
    ball.body.velocity.set(dir.x * speed, 0, dir.z * speed);
    roll = { t: 0, phase: (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.8, amp: 2.2 + Math.random() * 0.8, rails: railsUp };
    result = 'Rolling… the AI wobbles because it isn\'t perfectly predictable!';
    draw();
  }
  function resetPins() { pins.forEach(p => { resetBody(p.body); p.body.sleep(); }); }
  // a sleeping pin acts like a wall on first impact in cannon, so pins stay awake while the ball rolls
  const pinsAwake = (on) => pins.forEach(p => { p.body.allowSleep = !on; if (on) p.body.wakeUp(); });
  ctx.button('Bowl! 🎳', -1.3, Z0 - 1.6, bowl, { color: def.color });
  const railBtn = ctx.button('Guardrails: OFF', 1.3, Z0 - 1.6, () => {
    railsUp = !railsUp;
    railBtn.setLabel(`Guardrails: ${railsUp ? 'ON' : 'OFF'}`);
    ui.toast(railsUp ? '🛡️ Guardrails up! Rules keep the AI on track.' : 'Guardrails down. Anything can happen!');
    draw();
  }, { color: '#1fa463' });

  const upV = new CANNON.Vec3();
  const side = f.toWorld(1, 0, 0).sub(f.origin).normalize();
  engine.onUpdate((dt, t) => {
    const target = railsUp ? 0.15 + LY : -0.3;
    if (Math.abs(railY - target) > 0.001) { railY += (target - railY) * Math.min(1, dt * 6); placeRails(); }
    railM.emissiveIntensity = railsUp ? 0.5 + Math.sin(t * 3) * 0.2 : 0.1;
    const bp = f.toLocal(new THREE.Vector3().copy(ball.body.position));
    bl.position.set(bp.x, bp.y + 0.55, bp.z);
    if (!roll) return;
    roll.t += dt;
    const l = bp;
    // unpredictable wobble: a sideways push that changes over time
    if (l.z < Z1 - 1.8 && l.y > 0) {
      const acc = roll.amp * Math.sin(roll.t * 2.4 + roll.phase) * dt;
      ball.body.velocity.x += side.x * acc;
      ball.body.velocity.z += side.z * acc;
    }
    if (roll.t > 4.2) {
      let down = 0;
      for (const p of pins) {
        p.body.quaternion.vmult(new CANNON.Vec3(0, 1, 0), upV);
        const pl = f.toLocal(new THREE.Vector3().copy(p.body.position));
        const h = p.body.userData.home.p;
        const moved = Math.hypot(p.body.position.x - h.x, p.body.position.z - h.z);
        if (upV.y < 0.75 || moved > 0.25 || pl.y < 0.2) down++;
      }
      if (roll.rails) {
        best = Math.max(best, down);
        result = down >= 5 ? `${down} pins! The guardrails kept the AI on track. ✅` : `${down} pins. Try again, the guardrails will help!`;
        if (down >= 5) { ui.award(def.id, 'exp'); ui.toast('Guardrails + checks = AI that stays on task!', true); }
      } else {
        result = down >= 6 ? `${down} pins, lucky! Without guardrails you can't count on it. Try with guardrails ON.` : `Only ${down} pins: the AI drifted off-track into the gutter! Now turn the guardrails ON.`;
      }
      draw();
      roll = null;
      pinsAwake(false);
    }
  });
}
