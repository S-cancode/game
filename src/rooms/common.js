// Shared room building blocks: shell with door, lesson boards, buttons, quiz kiosk, robots.
import { THREE, CANNON, Frame, mat, plasterTexture, tileTexture, woodTexture, textPanelTexture, signTexture, makeScreen } from '../engine.js';
import { sfx } from '../audio.js';

export const ROOM_W = 20, ROOM_D = 22, WALL_H = 5, WALL_T = 0.4, DOOR_W = 3.4;

/** Build the room shell. Returns a Frame plus the ctx used by room builders. */
export function buildRoomShell(engine, ui, def, origin, yaw) {
  const f = new Frame(engine, origin, yaw);
  const wallMat = mat(0xffffff, { map: plasterTexture(def.wall || '#f3eee4'), rough: 0.9 });
  const trim = mat(def.color, { rough: 0.5 });
  const floorTex = def.floor === 'wood' ? woodTexture(def.floorHue || '#b88a5a') : tileTexture(def.floorHue || '#e9e4da', '#c2b9a8', 6);
  floorTex.repeat.set(ROOM_W / 4, ROOM_D / 4);
  f.floor(ROOM_W, ROOM_D, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 }));

  const hw = ROOM_W / 2, hd = ROOM_D / 2;
  // back wall (+z), side walls
  f.box(0, WALL_H / 2, hd, ROOM_W + WALL_T, WALL_H, WALL_T, wallMat);
  f.box(-hw, WALL_H / 2, 0, WALL_T, WALL_H, ROOM_D, wallMat);
  f.box(hw, WALL_H / 2, 0, WALL_T, WALL_H, ROOM_D, wallMat);
  // front wall with door gap (-z)
  const seg = (ROOM_W - DOOR_W) / 2;
  f.box(-(DOOR_W / 2 + seg / 2), WALL_H / 2, -hd, seg + WALL_T, WALL_H, WALL_T, wallMat);
  f.box(DOOR_W / 2 + seg / 2, WALL_H / 2, -hd, seg + WALL_T, WALL_H, WALL_T, wallMat);
  f.box(0, WALL_H - 0.6, -hd, DOOR_W, 1.2, WALL_T, wallMat);
  // coloured trim along wall tops and skirting
  for (const [x, z, w, d] of [[0, hd, ROOM_W + WALL_T, WALL_T], [-hw, 0, WALL_T, ROOM_D], [hw, 0, WALL_T, ROOM_D], [-(DOOR_W / 2 + seg / 2), -hd, seg + WALL_T, WALL_T], [DOOR_W / 2 + seg / 2, -hd, seg + WALL_T, WALL_T], [0, -hd, DOOR_W, WALL_T]]) {
    f.box(x, WALL_H + 0.08, z, w + 0.1, 0.16, d + 0.1, trim, { collide: false });
    f.box(x, 0.1, z, w + 0.04, 0.2, d + 0.04, trim, { collide: false, cast: false });
  }
  // exterior sign above door facing the hub (-z)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({ map: signTexture(`${def.icon} ${def.name}`, { bg: def.color }), roughness: 0.6 }));
  sign.rotation.y = Math.PI;
  f.add(sign, 0, WALL_H - 0.6, -hd - WALL_T / 2 - 0.02);
  // interior sign
  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({ map: signTexture(def.subtitle, { bg: '#fffdf7', fg: def.color, size: 70 }), roughness: 0.6 }));
  f.add(sign2, 0, WALL_H - 0.6, -hd + WALL_T / 2 + 0.02);

  // potted plants in the corners
  for (const [px, pz] of [[-8.9, 10.0], [8.9, 10.0], [-8.9, -10.0], [8.9, -10.0]]) addPlant(engine, f, px, pz);

  // warm interior lamp posts for extra realism (no shadows: cheap)
  const lamp = new THREE.PointLight(0xffe2b8, 6, 16, 1.6);
  f.add(lamp, 0, 4.2, 0);

  const ctx = makeCtx(engine, ui, def, f);
  return ctx;
}

const plantGeo = {
  pot: new THREE.CylinderGeometry(0.34, 0.26, 0.6, 16),
  soil: new THREE.CylinderGeometry(0.31, 0.31, 0.04, 16),
  leaf: new THREE.IcosahedronGeometry(0.42, 1),
  stem: new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6),
};
function addPlant(engine, f, x, z) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(plantGeo.pot, mat(0xc0643a, { rough: 0.8 }));
  pot.position.y = 0.3;
  const soil = new THREE.Mesh(plantGeo.soil, mat(0x3d2a1c, { rough: 1 }));
  soil.position.y = 0.59;
  const stem = new THREE.Mesh(plantGeo.stem, mat(0x4d6b2f, { rough: 0.9 }));
  stem.position.y = 0.95;
  g.add(pot, soil, stem);
  const leafM = mat(0x3f7f3a, { rough: 0.85 });
  for (const [lx, ly, lz, sc] of [[0, 1.5, 0, 1], [0.22, 1.25, 0.12, 0.75], [-0.2, 1.3, -0.1, 0.8], [0.05, 1.8, 0.05, 0.65]]) {
    const leaf = new THREE.Mesh(plantGeo.leaf, leafM);
    leaf.position.set(lx, ly, lz);
    leaf.scale.set(sc, sc * 1.1, sc);
    g.add(leaf);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  f.add(g, x, 0, z);
  const body = new CANNON.Body({ mass: 0 });
  body.addShape(new CANNON.Cylinder(0.34, 0.3, 0.6, 10));
  const p = f.toWorld(x, 0.3, z);
  body.position.set(p.x, p.y, p.z);
  engine.world.addBody(body);
}

export function makeCtx(engine, ui, def, f) {
  const ctx = {
    engine, ui, def, f, THREE, CANNON,
    /** lesson board on a wall: lesson = {title, short, body, analogy, tip, source} */
    board(id, lesson, x, y, z, ry, w = 3.2, h = 2.0) {
      const tex = textPanelTexture({ title: lesson.title, body: lesson.short, color: def.color, footer: 'Press E to read more', titleSize: 60, bodySize: 36 });
      const face = f.panel(tex, w, h, x, y, z, ry, 0x2b3345);
      face.userData.interact = () => ui.showCard(def.id, id, lesson, `${def.name} · Lesson`);
      face.userData.label = `Read: ${lesson.title}`;
      engine.addInteractable(face);
      ctx.boardIds.push(id);
      return face;
    },
    boardIds: [],
    /** Big push button on a pedestal. */
    button(label, x, z, onPress, { color = def.color, ry = 0, height = 1.0 } = {}) {
      const g = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, height, 24), mat(0x39404f, { rough: 0.4, metal: 0.4 }));
      ped.position.y = height / 2; ped.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 32), mat(color, { rough: 0.3, emissive: new THREE.Color(color).multiplyScalar(0.25) }));
      cap.position.y = height + 0.06;
      g.add(ped, cap);
      // name tag as a sprite so it always faces the player
      const tag = labelSprite(label, { scale: 0.62 });
      tag.position.set(0, height + 0.5, 0);
      g.add(tag);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      f.group.add(g);
      const body = new CANNON.Body({ mass: 0 });
      body.addShape(new CANNON.Cylinder(0.3, 0.34, height, 12));
      const p = f.toWorld(x, height / 2, z);
      body.position.set(p.x, p.y, p.z);
      engine.world.addBody(body);
      let cool = 0;
      cap.userData.interact = ped.userData.interact = () => {
        if (engine.time < cool) return;
        cool = engine.time + 0.35;
        cap.position.y = height + 0.01;
        setTimeout(() => (cap.position.y = height + 0.06), 160);
        sfx.click();
        onPress();
      };
      cap.userData.label = ped.userData.label = label;
      engine.addInteractable(cap); engine.addInteractable(ped);
      return {
        group: g, cap,
        setLabel(t) {
          cap.userData.label = ped.userData.label = t;
          const s2 = labelSprite(t, { scale: 0.62 });
          tag.material.map.dispose();
          tag.material.map = s2.material.map;
          tag.scale.copy(s2.scale);
        },
      };
    },
    /** Quiz kiosk. */
    quiz(questions, x, z, ry = 0) {
      const g = new THREE.Group();
      const baseMat = mat(0x2b3345, { rough: 0.4, metal: 0.3 });
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.5), baseMat);
      post.position.y = 0.65; post.castShadow = true;
      const scr = makeScreen(1.1, 0.75, 512, def.color);
      scr.draw((g2, w, h) => {
        g2.fillStyle = '#fff'; g2.textAlign = 'center';
        g2.font = '900 110px Nunito, system-ui'; g2.fillText('QUIZ', w / 2, h / 2 + 10);
        g2.font = '700 36px Nunito, system-ui'; g2.fillText('Press E to start', w / 2, h / 2 + 70);
      });
      scr.mesh.position.set(0, 1.62, 0.1);
      scr.mesh.rotation.x = -0.35;
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.9, 0.15), baseMat);
      head.position.set(0, 1.6, 0.02); head.rotation.x = -0.35; head.castShadow = true;
      g.add(post, head, scr.mesh);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      f.group.add(g);
      const body = new CANNON.Body({ mass: 0 });
      body.addShape(new CANNON.Box(new CANNON.Vec3(0.45, 1.0, 0.3)));
      const p = f.toWorld(x, 1.0, z);
      body.position.set(p.x, p.y, p.z);
      engine.world.addBody(body);
      for (const m of [scr.mesh, head, post]) {
        m.userData.interact = () => ui.showQuiz(def.id, def.name, questions);
        m.userData.label = 'Take the quiz ⭐';
        engine.addInteractable(m);
      }
      return g;
    },
    /** Status screen mounted in room. */
    screen(w, h, x, y, z, ry = 0, px = 768) {
      const s = makeScreen(w, h, px);
      s.mesh.position.set(x, y, z);
      s.mesh.rotation.y = ry;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), mat(0x1d2330, { rough: 0.4, metal: 0.4 }));
      frame.position.set(x, y, z);
      frame.rotation.y = ry;
      frame.translateZ(-0.05);
      f.group.add(frame, s.mesh);
      return s;
    },
    /** Grabbable dynamic object. */
    grabbable(mesh, shape, mass, x, y, z, label, opts) {
      const o = f.dynamic(mesh, shape, mass, x, y, z, opts);
      mesh.userData.grab = true;
      mesh.userData.label = label;
      engine.addInteractable(mesh);
      return o;
    },
    table(x, z, w, d, h = 0.9, ry = 0) {
      const wood = mat(0xffffff, { map: woodTexture('#9a6b43'), rough: 0.6 });
      f.box(x, h - 0.05, z, w, 0.1, d, wood, { rot: new THREE.Euler(0, ry, 0) });
      const legM = mat(0x3a3f4b, { rough: 0.5, metal: 0.5 });
      const c = Math.cos(ry), s = Math.sin(ry);
      for (const [lx, lz] of [[-w / 2 + 0.1, -d / 2 + 0.1], [w / 2 - 0.1, -d / 2 + 0.1], [-w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, d / 2 - 0.1]]) {
        f.box(x + lx * c + lz * s, (h - 0.1) / 2, z - lx * s + lz * c, 0.08, h - 0.1, 0.08, legM, { collide: false });
      }
    },
  };
  return ctx;
}

/** A friendly low-poly robot. Returns group with .setGlow(color) and .face */
export function makeRobot(color = 0x2f7bf6, scale = 1) {
  const g = new THREE.Group();
  const bodyM = mat(0xf4f6fa, { rough: 0.35, metal: 0.1 });
  const accent = mat(color, { rough: 0.4 });
  const dark = mat(0x1d2330, { rough: 0.3 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.45, 6, 16), bodyM);
  torso.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), bodyM);
  head.position.y = 1.35;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16, 0, Math.PI * 2, 0.9, 0.9), dark);
  visor.position.set(0, 1.35, 0.04);
  visor.rotation.x = Math.PI / 2;
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x6fd8ff, emissiveIntensity: 2.2 });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), eyeM);
  const e2 = e1.clone();
  e1.position.set(-0.09, 1.38, 0.28); e2.position.set(0.09, 1.38, 0.28);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22), dark);
  ant.position.y = 1.72;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.5 }));
  bulb.position.y = 1.85;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 24), accent);
  belt.rotation.x = Math.PI / 2; belt.position.y = 0.6;
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 20), dark);
  wheel.position.y = 0.16;
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), accent);
  armL.position.set(-0.42, 0.8, 0); armL.rotation.z = 0.25;
  const armR = armL.clone(); armR.position.x = 0.42; armR.rotation.z = -0.25;
  g.add(torso, head, visor, e1, e2, ant, bulb, belt, wheel, armL, armR);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.scale.setScalar(scale);
  g.userData.bulb = bulb;
  g.userData.eyes = eyeM;
  g.userData.armL = armL; g.userData.armR = armR;
  g.setGlow = (c) => { bulb.material.color.set(c); bulb.material.emissive.set(c); };
  return g;
}

/** Floating label sprite (always faces camera). */
export function labelSprite(text, { bg = 'rgba(29,35,48,.85)', fg = '#fff', size = 64, scale = 1 } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = `800 ${size}px Nunito, system-ui`;
  const w = Math.ceil(g.measureText(text).width) + 48;
  c.width = w; c.height = size + 36;
  g.font = `800 ${size}px Nunito, system-ui`;
  g.fillStyle = bg;
  const r = 24;
  g.beginPath(); g.roundRect(0, 0, w, c.height, r); g.fill();
  g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(text, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.set((w / c.height) * 0.4 * scale, 0.4 * scale, 1);
  return s;
}

