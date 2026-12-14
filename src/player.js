// First-person physics player: capsule body, mouse look, jump, grab & throw.
import { THREE, CANNON, GROUP_PLAYER, GROUP_WORLD, GROUP_HELD } from './engine.js';
import { sfx } from './audio.js';

export function createPlayer(engine, ui) {
  const { world, camera } = engine;
  const body = new CANNON.Body({ mass: 70, material: engine.mats.player, fixedRotation: true, linearDamping: 0.0 });
  body.addShape(new CANNON.Sphere(0.35), new CANNON.Vec3(0, 0.35, 0));
  body.addShape(new CANNON.Sphere(0.35), new CANNON.Vec3(0, 0.95, 0));
  body.addShape(new CANNON.Sphere(0.3), new CANNON.Vec3(0, 1.45, 0));
  body.collisionFilterGroup = GROUP_PLAYER;
  body.collisionFilterMask = GROUP_WORLD;
  body.allowSleep = false;
  body.updateMassProperties();
  world.addBody(body);

  const hand = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  hand.collisionFilterGroup = 0; hand.collisionFilterMask = 0;
  world.addBody(hand);

  const keys = {};
  let yaw = 0, pitch = 0;
  let locked = false;
  let dragLook = false, dragging = false;   // fallback when pointer lock is unavailable
  let everLocked = false;
  let held = null; // {body, constraint, prevMask, prevAngDamp}
  let lastJump = 0;
  const raycaster = new THREE.Raycaster();
  raycaster.far = 4.2;
  const center = new THREE.Vector2(0, 0);
  let focus = null;

  const player = {
    body, get yaw() { return yaw; }, get held() { return held; },
    enabled: false,
    teleport(pos, facingYaw) {
      body.position.set(pos.x, pos.y ?? 0.2, pos.z);
      body.velocity.setZero();
      if (facingYaw !== undefined) { yaw = facingYaw; pitch = -0.05; }
      if (held) drop();
    },
    lock() {
      if (locked || dragLook) return;
      const fail = () => {
        if (locked || dragLook) return;
        if (everLocked) return;   // e.g. browser cooldown after Esc: a click will re-lock
        dragLook = true;
        ui.toast('Tip: hold the mouse button and drag to look around', false, 5000);
      };
      try { Promise.resolve(engine.renderer.domElement.requestPointerLock?.()).catch(fail); } catch { fail(); }
      setTimeout(() => { if (!locked) fail(); }, 600);
    },
    get locked() { return locked; },
    drop: () => drop(),
  };

  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === engine.renderer.domElement;
    if (locked) everLocked = true;
    ui.onLockChange(locked);
  });
  document.addEventListener('mousemove', (e) => {
    if (!player.enabled || !(locked || (dragLook && dragging))) return;
    yaw -= e.movementX * 0.0022;
    pitch -= e.movementY * 0.0022;
    pitch = Math.max(-1.45, Math.min(1.45, pitch));
  });
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (!player.enabled || ui.modalOpen()) return;
    if (e.code === 'KeyE') use();
    if (e.code === 'KeyQ' && held) drop();
    if (e.code === 'KeyR' && focus?.userData.onReset) focus.userData.onReset();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  window.addEventListener('mouseup', () => { dragging = false; });
  engine.renderer.domElement.addEventListener('mousedown', (e) => {
    if (!player.enabled || ui.modalOpen()) return;
    if (dragLook) { dragging = true; if (e.button === 0 && held) throwHeld(); return; }
    if (!locked) { player.lock(); return; }
    if (e.button !== 0) return;
    if (held) throwHeld();
    else if (focus) use();
  });

  function grounded() {
    const from = new CANNON.Vec3(body.position.x, body.position.y + 0.3, body.position.z);
    const to = new CANNON.Vec3(body.position.x, body.position.y - 0.12, body.position.z);
    const res = new CANNON.RaycastResult();
    world.raycastClosest(from, to, { collisionFilterMask: GROUP_WORLD, skipBackfaces: true }, res);
    return res.hasHit;
  }

  function findFocus() {
    raycaster.setFromCamera(center, camera);
    const hits = raycaster.intersectObjects(engine.interactables, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.interact && !o.userData.grab) o = o.parent;
      if (!o) continue;
      if (held && o.userData.body === held.body) continue;
      return { obj: o, point: h.point };
    }
    return null;
  }

  function use() {
    if (held) { drop(); return; }
    if (!focus) return;
    if (focus.userData.interact) focus.userData.interact();
    else if (focus.userData.grab) grab(focus);
  }

  function grab(obj) {
    const b = obj.userData.body;
    if (!b) return;
    b.wakeUp();
    const c = new CANNON.PointToPointConstraint(hand, new CANNON.Vec3(0, 0, 0), b, new CANNON.Vec3(0, 0, 0), 900 + b.mass * 60);
    world.addConstraint(c);
    held = { body: b, constraint: c, prevMask: b.collisionFilterMask, prevGroup: b.collisionFilterGroup, prevAngDamp: b.angularDamping, prevLinDamp: b.linearDamping, obj };
    b.collisionFilterGroup = GROUP_HELD;
    b.collisionFilterMask = GROUP_WORLD;
    b.angularDamping = 0.95;
    b.linearDamping = 0.6;
    obj.userData.onGrab?.();
  }

  function release() {
    const h = held;
    world.removeConstraint(h.constraint);
    h.body.collisionFilterGroup = h.prevGroup;
    h.body.collisionFilterMask = h.prevMask;
    h.body.angularDamping = h.prevAngDamp;
    h.body.linearDamping = h.prevLinDamp;
    held = null;
    h.obj.userData.onRelease?.(h.body);
    return h;
  }
  function drop() { if (held) release(); }
  function throwHeld() {
    const h = release();
    sfx.whoosh();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const speed = 13 / Math.sqrt(Math.max(1, h.body.mass));
    h.body.velocity.set(dir.x * speed + body.velocity.x, dir.y * speed + 1.2, dir.z * speed + body.velocity.z);
    h.body.angularVelocity.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  }

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  player.update = (dt) => {
    // movement
    const active = player.enabled && !ui.modalOpen();
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    move.set(0, 0, 0);
    if (active) {
      if (keys.KeyW || keys.ArrowUp) move.add(fwd);
      if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
      if (keys.KeyD || keys.ArrowRight) move.add(right);
      if (keys.KeyA || keys.ArrowLeft) move.sub(right);
    }
    const onGround = grounded();
    const speed = (keys.ShiftLeft || keys.ShiftRight) ? 7.5 : 4.6;
    if (move.lengthSq() > 0) move.normalize().multiplyScalar(speed);
    const accel = onGround ? 14 : 3;
    const k = Math.min(1, accel * dt);
    body.velocity.x += (move.x - body.velocity.x) * k;
    body.velocity.z += (move.z - body.velocity.z) * k;
    if (active && keys.Space && onGround && engine.time - lastJump > 0.35) {
      body.velocity.y = 5.2;
      lastJump = engine.time;
    }
    if (body.position.y < -10) player.teleport(new THREE.Vector3(0, 1, 8), 0);

    // camera
    camera.position.set(body.position.x, body.position.y + 1.62, body.position.z);
    camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

    // hand target
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const holdDist = held ? Math.min(2.4, 1.4 + (held.body.boundingRadius || 0.3)) : 2.2;
    hand.position.set(camera.position.x + dir.x * holdDist, camera.position.y + dir.y * holdDist, camera.position.z + dir.z * holdDist);
    if (held) {
      const d = held.body.position.distanceTo(hand.position);
      if (d > 3.5) drop();
    }

    // focus
    focus = active ? findFocus()?.obj ?? null : null;
    if (held) ui.setPrompt('<kbd>Click</kbd>throw &nbsp; <kbd>E</kbd>drop');
    else if (focus) ui.setPrompt(`<kbd>E</kbd>${focus.userData.label || (focus.userData.grab ? 'Grab' : 'Use')}`);
    else ui.setPrompt(null);
    ui.setCrosshair(!!focus || !!held);
  };

  return player;
}
