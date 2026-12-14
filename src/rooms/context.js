// Room 2 — The Memory Backpack: a conveyor-belt context window. Oldest tokens fall off into "Forgotten".
import { THREE, CANNON, mat } from '../engine.js';
import { labelSprite } from './common.js';
import { wordCubeTexture } from './brain.js';

const MESSAGES = [
  { words: ['My', 'dog', 'is', 'Rex'], color: '#e0483e' },
  { words: ['I', 'like', 'to', 'skate'], color: '#2f7bf6' },
  { words: ['Tell', 'me', 'a', 'joke'], color: '#1fa463' },
  { words: ['Let\'s', 'chat', 'some', 'more'], color: '#f2a100' },
  { words: ['What\'s', 'my', 'dog\'s', 'name?'], color: '#7c4dff', question: true },
  { words: ['Blah', 'blah', 'blah', 'blah'], color: '#5b6a88' },
];

export function buildContext(ctx) {
  const { f, engine, ui, def } = ctx;
  const Z = 5.2, BY = 1.0, X0 = -3.2, X1 = 3.2;
  const len = X1 - X0;

  // belt frame + moving belt texture
  const beltTexC = document.createElement('canvas');
  beltTexC.width = 256; beltTexC.height = 64;
  const bg = beltTexC.getContext('2d');
  bg.fillStyle = '#2a2d33'; bg.fillRect(0, 0, 256, 64);
  bg.fillStyle = '#3a3e46';
  for (let x = 0; x < 256; x += 32) bg.fillRect(x, 0, 6, 64);
  const beltTex = new THREE.CanvasTexture(beltTexC);
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set(len / 0.8, 1);
  beltTex.colorSpace = THREE.SRGBColorSpace;
  const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.9 });
  f.box((X0 + X1) / 2, BY - 0.1, Z, len, 0.2, 0.8, beltMat, { phys: engine.mats.slippery });
  const rail = mat(0xff7a3d, { rough: 0.4, metal: 0.3 });
  f.box((X0 + X1) / 2, BY + 0.12, Z - 0.45, len + 0.2, 0.25, 0.08, rail);
  f.box((X0 + X1) / 2, BY + 0.12, Z + 0.45, len + 0.2, 0.25, 0.08, rail);
  f.box(X0 - 0.1, BY + 0.12, Z, 0.08, 0.25, 0.98, rail);
  const legM = mat(0x3a3f4b, { metal: 0.5, rough: 0.5 });
  for (const x of [X0 + 0.2, 0, X1 - 0.2]) for (const dz of [-0.35, 0.35]) f.box(x, (BY - 0.2) / 2, Z + dz, 0.1, BY - 0.2, 0.1, legM, { collide: false });
  // rollers at each end
  for (const x of [X0, X1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.82, 16), mat(0x9aa3b5, { metal: 0.8, rough: 0.3 }));
    r.rotation.x = Math.PI / 2;
    f.add(r, x, BY - 0.1, Z);
  }
  // Forgotten bin at the far end
  const binM = mat(0xc0392b, { rough: 0.6 });
  const bx = X1 + 0.9;
  f.box(bx, 0.05, Z, 1.4, 0.1, 1.4, binM);
  f.box(bx - 0.7, 0.35, Z, 0.08, 0.7, 1.4, binM);
  f.box(bx + 0.7, 0.35, Z, 0.08, 0.7, 1.4, binM);
  f.box(bx, 0.35, Z - 0.7, 1.4, 0.7, 0.08, binM);
  f.box(bx, 0.35, Z + 0.7, 1.4, 0.7, 0.08, binM);
  const fl = labelSprite('🗑️ Forgotten', { bg: 'rgba(192,57,43,.95)', scale: 0.9 });
  fl.position.set(bx, 1.2, Z);
  f.group.add(fl);
  const wl = labelSprite('🎒 Context window (AI memory): 15 tokens', { bg: 'rgba(255,122,61,.95)', scale: 0.75 });
  wl.position.set(0, 2.25, Z + 0.6);
  f.group.add(wl);
  const nl = labelSprite('← New tokens enter here', { scale: 0.7 });
  nl.position.set(X0 - 0.2, 1.65, Z - 0.6);
  f.group.add(nl);
  // capacity markers
  for (let k = 0; k <= 15; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.1), mat(0xffffff, { emissive: 0x888888 }));
    f.add(m, X0 + 0.25 + k * (len - 0.3) / 15, BY + 0.26, Z - 0.45);
  }

  const beltDir = f.toWorld(1, 0, 0).sub(f.origin).normalize();

  // cube pool
  const cubes = [];
  const shape = new CANNON.Box(new CANNON.Vec3(0.18, 0.18, 0.18));
  function spawnCube(word, color, msgIdx) {
    let c = cubes.find(c => c.parked);
    if (!c) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), new THREE.MeshStandardMaterial({ roughness: 0.5 }));
      c = f.dynamic(m, shape, 0.4, X0 + 0.3, BY + 0.5, Z, { sleep: true });
      c.body.fixedRotation = true;   // tokens slide along the belt instead of tumbling
      c.body.updateMassProperties();
      cubes.push(c);
    } else {
      engine.world.addBody(c.body);
      c.parked = false;
      c.mesh.visible = true;
    }
    c.mesh.material.map?.dispose();
    c.mesh.material.map = wordCubeTexture(word, color);
    c.mesh.material.needsUpdate = true;
    c.word = word; c.msg = msgIdx;
    const p = f.toWorld(X0 + 0.25, BY + 0.2, Z);
    c.body.position.set(p.x, p.y, p.z);
    const q = f.worldQuat(); c.body.quaternion.set(q.x, q.y, q.z, q.w);
    c.body.velocity.setZero(); c.body.angularVelocity.setZero();
    c.body.wakeUp();
  }
  function park(c) {
    engine.world.removeBody(c.body);
    c.parked = true; c.mesh.visible = false;
  }

  const scr = ctx.screen(3.4, 1.9, 0, 3.4, Z + 1.6, Math.PI);
  let aiLine = 'Send a message to start chatting!';
  let forgottenCount = 0;
  let sawForget = false, clearedAfterForget = false;
  function onBelt(c) {
    const l = f.toLocal(new THREE.Vector3().copy(c.body.position));
    return l.x > X0 - 0.2 && l.x < X1 && l.y > BY - 0.1 && l.y < BY + 1.2 && Math.abs(l.z - Z) < 0.5;
  }
  function inBin(c) {
    const l = f.toLocal(new THREE.Vector3().copy(c.body.position));
    return l.x > X1 + 0.15 && l.y < 1.0;
  }
  function draw() {
    const used = cubes.filter(c => !c.parked && onBelt(c)).length;
    scr.draw((g, w, h) => {
      g.fillStyle = '#fff'; g.textAlign = 'left';
      g.font = '800 40px Nunito, system-ui';
      g.fillText('AI memory used', 30, 60);
      g.fillStyle = '#39404f'; g.fillRect(30, 84, w - 60, 44);
      g.fillStyle = used >= 14 ? '#e0483e' : '#ff9a5c';
      g.fillRect(30, 84, (w - 60) * Math.min(1, used / 15), 44);
      g.fillStyle = '#fff'; g.font = '800 30px Nunito, system-ui';
      g.fillText(`${used} / 15 tokens  ·  forgotten: ${forgottenCount}`, 40, 116);
      g.font = '700 34px Nunito, system-ui';
      g.fillStyle = '#9fe8ff';
      g.fillText('🤖 AI says:', 30, 190);
      g.fillStyle = '#fff';
      const words = aiLine.split(' ');
      let line = '', y = 240;
      for (const wd of words) {
        if (g.measureText(line + wd).width > w - 60) { g.fillText(line, 30, y); line = ''; y += 44; }
        line += wd + ' ';
      }
      g.fillText(line, 30, y);
    });
  }
  draw();

  let msgIdx = 0;
  let queue = [];     // words waiting to enter
  let beltRun = 0;    // seconds of belt running left
  let dropT = 0;
  let clearing = 0;
  let pendingQuestion = false;
  function send() {
    if (queue.length || clearing > 0) return;
    const m = MESSAGES[Math.min(msgIdx, MESSAGES.length - 1)];
    const idx = msgIdx++;
    queue = m.words.map(w => ({ w, color: m.color, idx }));
    aiLine = `You said: "${m.words.join(' ')}"`;
    pendingQuestion = !!m.question;
    draw();
  }
  function newChat() {
    clearing = 3.0;
    queue = [];
    msgIdx = 0;
    forgottenCount = 0;
    aiLine = 'New chat! My memory is empty and fresh. ✨';
    if (sawForget) clearedAfterForget = true;
    draw();
  }
  ctx.button('Send message', -1.4, Z - 2.2, send, { color: def.color });
  ctx.button('New chat', 1.4, Z - 2.2, newChat, { color: '#1fa463' });

  ctx.debug = () => ({ queue: queue.length, beltRun, clearing, msgIdx, dropT, cubes: cubes.length });
  let texOff = 0;
  engine.onUpdate((dt) => {
    // feed queued tokens onto the belt
    if (queue.length) {
      dropT -= dt;
      if (dropT <= 0) {
        const q = queue.shift();
        spawnCube(q.w, q.color, q.idx);
        dropT = 0.38;
        beltRun = Math.max(beltRun, 0.4);
      }
    }
    if (clearing > 0) { clearing = Math.max(0, clearing - dt); beltRun = Math.max(beltRun, 0.1); }
    const speed = clearing > 0 ? 3.2 : 1.05;
    if (beltRun > 0) {
      beltRun -= dt;
      texOff -= dt * speed / 0.8;
      beltTex.offset.x = texOff;
      // the belt carries tokens along exactly (position-driven, like a real belt with grip)
      for (const c of cubes) {
        if (c.parked || !onBelt(c)) continue;
        c.body.wakeUp();
        c.body.position.x += beltDir.x * speed * dt;
        c.body.position.z += beltDir.z * speed * dt;
        c.body.velocity.x = beltDir.x * speed;
        c.body.velocity.z = beltDir.z * speed;
      }
    } else {
      // belt stopped: tokens stop too (deterministic travel per token)
      for (const c of cubes) {
        if (c.parked || !onBelt(c)) continue;
        c.body.velocity.x = 0; c.body.velocity.z = 0;
      }
    }
    // tokens hanging over the end always slide off into "Forgotten"
    for (const c of cubes) {
      if (c.parked) continue;
      const l = f.toLocal(new THREE.Vector3().copy(c.body.position));
      if (l.x >= X1 - 0.05 && l.x < X1 + 0.5 && l.y > BY - 0.1) {
        c.body.wakeUp();
        c.body.velocity.x = beltDir.x * 1.2; c.body.velocity.z = beltDir.z * 1.2;
      }
    }
    // cubes that fell into the bin
    for (const c of cubes) {
      if (c.parked) continue;
      if (inBin(c) && !c.counted) {
        c.counted = true;
        forgottenCount++;
        if (!sawForget) {
          sawForget = true;
          ui.toast('Oh no! The oldest tokens fell out of the memory backpack!', false, 4000);
        }
        draw();
        setTimeout(() => { park(c); c.counted = false; }, 4000);
      }
    }
    if (pendingQuestion && !queue.length && beltRun <= 0) {
      pendingQuestion = false;
      const knowsRex = cubes.some(c => !c.parked && c.word === 'Rex' && onBelt(c));
      aiLine = knowsRex ? 'Your dog is called Rex! 🐶 (It\'s still in my memory.)' : 'Hmm… I don\'t know! 😅 "Rex" fell out of my memory backpack. Start a new chat and tell me again!';
      draw();
    }
    if (clearedAfterForget && clearing <= 0 && !ui.hasAward(def.id, 'exp')) {
      ui.award(def.id, 'exp');
    }
  });
  setInterval(draw, 600);
}
