// Room 10 — AI Business Market: a real hinged see-saw weighing PRICE against VALUE.
import { THREE, CANNON, mat, woodTexture } from '../engine.js';
import { makeRobot, labelSprite } from './common.js';
import { wordCubeTexture } from './brain.js';

export function buildMarket(ctx) {
  const { f, engine, ui, def } = ctx;
  const SZ = 5.4, PY = 1.25, PL = 4.6;

  // fulcrum
  const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.6, PY - 0.05, 3), mat(0x39404f, { metal: 0.5, rough: 0.4 }));
  tri.rotation.y = Math.PI / 6;
  f.add(tri, 0, (PY - 0.05) / 2, SZ);
  tri.castShadow = true;
  const pivot = new CANNON.Body({ mass: 0 });
  const pp = f.toWorld(0, PY, SZ); pivot.position.set(pp.x, pp.y, pp.z);
  const q = f.worldQuat(); pivot.quaternion.set(q.x, q.y, q.z, q.w);
  pivot.collisionFilterGroup = 0; pivot.collisionFilterMask = 0;
  engine.world.addBody(pivot);
  // stoppers under the ends
  const stopM = mat(0x5b6a88, { rough: 0.6 });
  f.box(-PL / 2 + 0.3, 0.35, SZ, 0.5, 0.7, 1.0, stopM);
  f.box(PL / 2 - 0.3, 0.35, SZ, 0.5, 0.7, 1.0, stopM);

  // plank with lips (compound body)
  const wood = mat(0xffffff, { map: woodTexture('#a0703f'), rough: 0.6 });
  const plankG = new THREE.Group();
  const plankMesh = new THREE.Mesh(new THREE.BoxGeometry(PL, 0.1, 1.1), wood);
  plankG.add(plankMesh);
  const goldM = mat(0xffc53d, { metal: 0.5, rough: 0.3 });
  const greenM = mat(0x2e9e5b, { rough: 0.5 });
  const lips = [
    [-PL / 2 + 0.03, 0.15, 0, 0.06, 0.3, 1.1, goldM], [PL / 2 - 0.03, 0.15, 0, 0.06, 0.3, 1.1, greenM],
    [-PL / 4, 0.15, -0.52, PL / 2, 0.3, 0.06, goldM], [-PL / 4, 0.15, 0.52, PL / 2, 0.3, 0.06, goldM],
    [PL / 4, 0.15, -0.52, PL / 2, 0.3, 0.06, greenM], [PL / 4, 0.15, 0.52, PL / 2, 0.3, 0.06, greenM],
  ];
  const plankShapes = [{ shape: new CANNON.Box(new CANNON.Vec3(PL / 2, 0.05, 0.55)), offset: new CANNON.Vec3(0, 0, 0) }];
  for (const [x, y, z, w, h, d, m] of lips) {
    const lm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    lm.position.set(x, y, z);
    plankG.add(lm);
    plankShapes.push({ shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), offset: new CANNON.Vec3(x, y, z) });
  }
  plankG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const plank = f.dynamic(plankG, plankShapes, 4, 0, PY, SZ, { sleep: false, angularDamping: 0.6 });
  const hinge = new CANNON.HingeConstraint(pivot, plank.body, {
    pivotA: new CANNON.Vec3(0, 0, 0), axisA: new CANNON.Vec3(0, 0, 1),
    pivotB: new CANNON.Vec3(0, 0, 0), axisB: new CANNON.Vec3(0, 0, 1),
  });
  engine.world.addConstraint(hinge);

  const lp = labelSprite('💰 PRICE (what they pay)', { bg: 'rgba(201,144,26,.95)', scale: 0.8 });
  lp.position.set(-PL / 4 - 0.4, 2.6, SZ);
  f.group.add(lp);
  const lv = labelSprite('✅ VALUE (what they get)', { bg: 'rgba(46,158,91,.95)', scale: 0.8 });
  lv.position.set(PL / 4 + 0.4, 2.6, SZ);
  f.group.add(lv);

  // customer robot
  const customer = makeRobot(0xffc53d, 1.15);
  f.add(customer, 0, 0, SZ + 2.2);
  customer.rotation.y = Math.PI;
  const cb = new CANNON.Body({ mass: 0 });
  cb.addShape(new CANNON.Cylinder(0.45, 0.45, 2.0, 10));
  const cp = f.toWorld(0, 1.0, SZ + 2.2); cb.position.set(cp.x, cp.y, cp.z);
  engine.world.addBody(cb);
  const bubble = labelSprite('Hmm… that\'s too expensive for me.', { scale: 0.8 });
  bubble.position.set(0, 2.75, SZ + 2.2);
  f.group.add(bubble);
  let said = '';
  function say(t) {
    if (t === said) return;
    said = t;
    const s = labelSprite(t, { scale: 0.8 });
    bubble.material.map.dispose();
    bubble.material.map = s.material.map;
    bubble.scale.copy(s.scale);
  }
  const cl = labelSprite('🧑‍💼 Customer: a busy dentist', { scale: 0.65 });
  cl.position.set(0, 3.25, SZ + 2.2);
  f.group.add(cl);

  // coins (price) preloaded + spare, value blocks on a table
  const coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 32);
  const coinShape = new CANNON.Cylinder(0.24, 0.24, 0.14, 16);
  const coinM = mat(0xffc53d, { metal: 0.85, rough: 0.25 });
  const coins = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(coinGeo, coinM);
    coins.push(ctx.grabbable(m, coinShape, 0.8, -PL / 4 - 0.4 + (i % 2) * 0.55, PY + 0.2 + i * 0.16, SZ + (i === 2 ? 0.2 : -0.1), 'Grab £100 price coin'));
  }
  ctx.table(-6.2, 4.6, 1.6, 2.4, 0.9);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(coinGeo, coinM);
    coins.push(ctx.grabbable(m, coinShape, 0.8, -6.2, 0.98 + i * 0.16, 4.0 + i * 0.5, 'Grab £100 price coin'));
  }
  const cl2 = labelSprite('💰 Price coins (£100 each)', { scale: 0.7 });
  cl2.position.set(-6.2, 1.9, 4.6);
  f.group.add(cl2);

  ctx.table(6.2, 4.6, 1.6, 2.6, 0.9);
  const VALUES = ['5h saved', 'No missed calls', '+10 bookings', '5h saved', 'Happy clients'];
  const blocks = VALUES.map((v, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ map: wordCubeTexture(v, '#2e9e5b'), roughness: 0.5 }));
    return ctx.grabbable(m, new CANNON.Box(new CANNON.Vec3(0.2, 0.2, 0.2)), 1.3, 6.0 + (i % 2) * 0.5, 1.12, 3.6 + Math.floor(i / 2) * 0.55, `Grab value block: ${v}`);
  });
  const vl = labelSprite('✅ Value blocks: what your AI automation gives', { scale: 0.7 });
  vl.position.set(6.2, 1.9, 4.6);
  f.group.add(vl);
  ctx.button('Reset scale', 0, SZ - 2.4, () => {
    [...coins, ...blocks].forEach(o => { const h = o.body.userData.home; o.body.position.copy(h.p); o.body.quaternion.copy(h.q); o.body.velocity.setZero(); o.body.angularVelocity.setZero(); o.body.wakeUp(); });
  }, { color: '#8a93a6' });

  // sleeping bodies weigh nothing in cannon, so everything that can sit on the scale stays awake
  for (const o of [...coins, ...blocks]) o.body.allowSleep = false;

  // tilt detection
  const xAxis = new CANNON.Vec3();
  let tiltT = 0;
  engine.onUpdate((dt) => {
    plank.body.quaternion.vmult(new CANNON.Vec3(1, 0, 0), xAxis);
    const tilt = xAxis.y; // >0: right (value) side up; <0: value side down
    if (tilt < -0.12) {
      tiltT += dt;
      say('Deal! 🤝 It\'s worth way more than it costs!');
      if (tiltT > 1.0 && !ui.hasAward(def.id, 'exp')) {
        ui.award(def.id, 'exp');
        ui.toast('When VALUE is bigger than PRICE, customers say yes!', true, 4500);
      }
    } else if (tilt > 0.12) {
      tiltT = 0;
      say('Hmm… that\'s too expensive for me. 😕');
    } else {
      tiltT = 0;
      say('It\'s close… show me more value! 🤔');
    }
  });
}
