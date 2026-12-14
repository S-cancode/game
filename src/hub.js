// Central hub: 12-sided atrium with doors to every room, AI core, history timeline, walkways, trees.
import { THREE, CANNON, Frame, mat, plasterTexture, tileTexture, grassTexture, textPanelTexture, signTexture } from './engine.js';
import { HISTORY } from './content.js';
import { VIDEOS } from './videos.js';
import { makeRobot, labelSprite } from './rooms/common.js';

export const HUB_R = 20;          // apothem of the hub polygon
export const ROOM_INNER = 38;     // distance from center to room door
export const ROOM_CENTER = 49;    // distance from center to room center
export const CORRIDOR_W = 3.4;

export function buildHub(engine, ui, rooms) {
  const { scene, world } = engine;
  const n = rooms.length;
  const center = new Frame(engine, new THREE.Vector3(0, 0, 0), 0);

  // Ground: grass everywhere
  const gt = grassTexture();
  const grass = new THREE.Mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 }));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  // Hub floor
  const ft = tileTexture('#ece6da', '#b8ae9c', 8);
  ft.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(HUB_R / Math.cos(Math.PI / n), n, Math.PI / n / 1), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2;
  floor.rotation.z = 0;
  floor.position.y = 0.012;
  floor.receiveShadow = true;
  scene.add(floor);
  // inner mosaic ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.0, 64), mat(0x2f7bf6, { rough: 0.35 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.receiveShadow = true;
  scene.add(ring);

  // Hub walls with door openings
  const wallMat = mat(0xffffff, { map: plasterTexture('#f4efe6'), rough: 0.9 });
  const side = 2 * HUB_R * Math.tan(Math.PI / n);
  const seg = (side - CORRIDOR_W) / 2;
  const H = 6;
  rooms.forEach((r, i) => {
    const a = (i / n) * Math.PI * 2;
    const f = new Frame(engine, new THREE.Vector3(Math.sin(a) * HUB_R, 0, Math.cos(a) * HUB_R), a);
    // local -z points to hub center, local x runs along the wall
    f.box(-(CORRIDOR_W / 2 + seg / 2), H / 2, 0, seg + 0.55, H, 0.5, wallMat);
    f.box(CORRIDOR_W / 2 + seg / 2, H / 2, 0, seg + 0.55, H, 0.5, wallMat);
    f.box(0, H - 0.8, 0, CORRIDOR_W, 1.6, 0.5, wallMat);
    const trim = mat(r.color, { rough: 0.5 });
    f.box(0, H + 0.1, 0, side + 0.6, 0.2, 0.6, trim, { collide: false });
    // door frame pillars
    f.box(-CORRIDOR_W / 2 - 0.15, (H - 1.6) / 2, 0, 0.3, H - 1.6, 0.7, trim, { collide: false });
    f.box(CORRIDOR_W / 2 + 0.15, (H - 1.6) / 2, 0, 0.3, H - 1.6, 0.7, trim, { collide: false });
    // sign inside hub above the door
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.95), new THREE.MeshStandardMaterial({ map: signTexture(`${r.icon} ${r.name}`, { bg: r.color }), roughness: 0.6 }));
    sign.rotation.y = Math.PI;
    f.add(sign, 0, H - 0.8, -0.27);
    // hub-side stars indicator
    r._hubStarSprite = null;

    // corridor from hub wall to room door
    const len = ROOM_INNER - HUB_R;
    const cf = new Frame(engine, new THREE.Vector3(Math.sin(a) * (HUB_R + len / 2), 0, Math.cos(a) * (HUB_R + len / 2)), a);
    const pt = tileTexture('#d9d2c5', '#a99f8e', 2);
    const pave = pt.clone(); pave.needsUpdate = true; pave.repeat.set(1, len / 3);
    cf.floor(CORRIDOR_W + 0.8, len, new THREE.MeshStandardMaterial({ map: pave, roughness: 0.7 }), 0.015);
    const hedgeMat = mat(0x3e6b2f, { rough: 1 });
    cf.box(-(CORRIDOR_W / 2 + 0.6), 0.7, 0, 0.8, 1.4, len, hedgeMat);
    cf.box(CORRIDOR_W / 2 + 0.6, 0.7, 0, 0.8, 1.4, len, hedgeMat);
    // lamp posts along corridor
    for (const z of [-len / 2 + 3, len / 2 - 3]) {
      for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8), mat(0x2b3345, { metal: 0.6, rough: 0.4 }));
        post.castShadow = true;
        cf.add(post, sx * (CORRIDOR_W / 2 + 0.6), 2.7, z);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe0a0, emissiveIntensity: 1.2 }));
        cf.add(bulb, sx * (CORRIDOR_W / 2 + 0.6), 4.05, z);
      }
    }
    // floor arrow & label near hub door
    const arrow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: signTexture(`${r.name} →`, { bg: r.color, size: 80, h: 200 }), roughness: 0.6 }));
    arrow.rotation.x = -Math.PI / 2;
    arrow.rotation.z = Math.PI;
    cf.add(arrow, 0, 0.03, -len / 2 + 2.2);
  });

  // Central AI core: pedestal + floating glowing icosahedron with rings
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 1.0, 48), mat(0xe9e4da, { rough: 0.4 }));
  ped.position.y = 0.5; ped.castShadow = true; ped.receiveShadow = true;
  scene.add(ped);
  const pedBody = new CANNON.Body({ mass: 0 });
  pedBody.addShape(new CANNON.Cylinder(1.6, 2.0, 1.0, 16));
  pedBody.position.set(0, 0.5, 0);
  world.addBody(pedBody);
  const coreMat = new THREE.MeshPhysicalMaterial({ color: 0x7fc8ff, emissive: 0x2f7bf6, emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), coreMat);
  core.position.y = 3.0;
  core.castShadow = true;
  scene.add(core);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.15, 1)), new THREE.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.6 }));
  wire.position.y = 3.0;
  scene.add(wire);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.6 + i * 0.35, 0.03, 8, 96), new THREE.MeshStandardMaterial({ color: [0xff7a3d, 0x7c4dff, 0x1fa463][i], emissive: [0xff7a3d, 0x7c4dff, 0x1fa463][i], emissiveIntensity: 1.2 }));
    r.position.y = 3.0;
    scene.add(r);
    rings.push(r);
  }
  const coreLight = new THREE.PointLight(0x7fc8ff, 8, 14, 1.8);
  coreLight.position.y = 3.0;
  scene.add(coreLight);
  core.userData.interact = () => ui.showCard(null, null, {
    title: 'Welcome to AI Academy!',
    body: [
      'Hi, I\'m the AI Core! This whole campus was built from 100 videos by Nate Herk, a YouTuber who teaches people how to use AI to build things and run businesses.',
      'Around you are 12 doors. Each one leads to a room about a big AI idea: how AI thinks, memory, prompting, agents, skills, teamwork, automation, second brains, choosing models, business, safety and building apps.',
      'In every room: read the boards, do the hands-on experiment, and take the quiz. Collect all 36 stars to become an AI Master!',
    ],
    tip: 'Press M to open the map and teleport. Walk around this core to learn the history of AI.',
  }, 'AI Academy');
  core.userData.label = 'Talk to the AI Core';
  engine.addInteractable(core);

  // Guide robot next to spawn
  const guide = makeRobot(0xff7a3d, 1.1);
  guide.position.set(2.8, 0, 9.5);
  guide.rotation.y = -0.3;
  scene.add(guide);
  const guideBody = new CANNON.Body({ mass: 0 });
  guideBody.addShape(new CANNON.Cylinder(0.4, 0.4, 1.9, 10));
  guideBody.position.set(2.8, 0.95, 9.5);
  world.addBody(guideBody);
  const gl = labelSprite('Byte the guide · press E', { scale: 0.9 });
  gl.position.set(2.8, 2.45, 9.5);
  scene.add(gl);
  guide.traverse(o => {
    if (o.isMesh) {
      o.userData.interact = () => ui.showCard(null, null, {
        title: 'Hi, I\'m Byte! 👋',
        body: [
          'I\'m a little AI helper robot. Here\'s my advice for exploring: start with The Word Machine to learn how AI thinks, then visit the other rooms in any order you like.',
          'Everything here has real physics. Pick things up with E, throw them with a click, and knock stuff over. Experimenting is how you learn!',
          'Nate\'s big lesson: watching videos isn\'t enough. You have to actually try things. So go and play!',
        ],
        tip: 'Press H any time for help with the controls.',
        source: 'Why Watching AI Videos Isn\'t Enough · So You Learned Claude, Now What?',
      }, 'Guide');
      o.userData.label = 'Talk to Byte';
    }
  });
  engine.addInteractable(guide);

  // History timeline: 8 stands in a ring, facing outward
  HISTORY.forEach((h, i) => {
    const a = (i / HISTORY.length) * Math.PI * 2 + Math.PI / HISTORY.length;
    const R = 9.5;
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), mat(0x2b3345, { metal: 0.5, rough: 0.4 }));
    stand.position.y = 0.5;
    stand.castShadow = true;
    const tex = textPanelTexture({ title: `${h.year} · ${h.title}`, body: h.text, color: '#2f7bf6', w: 1024, h: 560, titleSize: 58, bodySize: 40 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.98), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    face.position.set(0, 1.45, 0.035);
    face.rotation.x = -0.2;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.08, 0.06), mat(0x2b3345, { metal: 0.3, rough: 0.5 }));
    back.position.set(0, 1.45, 0);
    back.rotation.x = -0.2;
    back.castShadow = true;
    g.add(stand, back, face);
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    g.rotation.y = a;
    scene.add(g);
    face.userData.interact = () => ui.showCard(null, null, { title: `${h.year}: ${h.title}`, body: [h.text], source: '100 Years of Artificial Intelligence Explained' }, 'History of AI');
    face.userData.label = `History: ${h.year}`;
    engine.addInteractable(face);
    const b = new CANNON.Body({ mass: 0 });
    b.addShape(new CANNON.Box(new CANNON.Vec3(0.95, 1.0, 0.1)));
    b.position.set(g.position.x, 1.0, g.position.z);
    b.quaternion.setFromEuler(0, a, 0);
    world.addBody(b);
  });

  // Video Library board near spawn: all 100 videos, grouped by the room they feed
  {
    const g = new THREE.Group();
    const tex = textPanelTexture({
      title: '📺 The 100-Video Library',
      body: `Every room here was built from Nate Herk's last 100 YouTube videos.\n${VIDEOS.length} videos → ${rooms.length} rooms.`,
      color: '#ff7a3d', footer: 'Press E to browse every video', titleSize: 64, bodySize: 38,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    face.position.set(0, 1.9, 0.06);
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.05, 0.1), mat(0x2b3345, { metal: 0.3, rough: 0.5 }));
    back.position.y = 1.9;
    back.castShadow = true;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mat(0x2b3345, { metal: 0.5 }));
    legs.position.y = 0.45;
    g.add(back, face, legs);
    g.position.set(-6.2, 0, 11.2);
    g.rotation.y = 0.55;
    scene.add(g);
    const b = new CANNON.Body({ mass: 0 });
    b.addShape(new CANNON.Box(new CANNON.Vec3(1.6, 1.4, 0.1)));
    b.position.set(-6.2, 1.4, 11.2);
    b.quaternion.setFromEuler(0, 0.55, 0);
    world.addBody(b);
    face.userData.interact = () => ui.showCard(null, null, {
      title: 'The 100-Video Library',
      body: ['These are the last 100 videos from Nate Herk\'s YouTube channel, sorted by the room that teaches their big idea. Walk into any room to learn it with real experiments!'],
      list: rooms.map(r => ({ heading: `${r.icon} ${r.name}`, items: VIDEOS.filter(v => v.room === r.id).map(v => v.title) })),
    }, 'Video Library');
    face.userData.label = 'Browse the 100 videos';
    engine.addInteractable(face);
  }

  // Physics toys: a few balls and a crate stack near spawn
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const ballTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ff7a3d';
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i * 37) % 256, (i * 53) % 128, 14, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  ballMat.map = ballTex;
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 16), ballMat);
    const o = center.dynamic(m, new CANNON.Sphere(0.22), 0.45, -4 + i * 0.6, 0.3, 12, { material: engine.mats.bouncy, linearDamping: 0.15, angularDamping: 0.2 });
    m.userData.grab = true; m.userData.label = 'Grab ball';
    engine.addInteractable(m);
  }
  const crateMat = new THREE.MeshStandardMaterial({ map: (() => { const t = tileTexture('#c89a5f', '#8a6134', 2).clone(); t.needsUpdate = true; t.repeat.set(1, 1); return t; })(), roughness: 0.8 });
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 3 - row; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), crateMat);
      center.dynamic(m, new CANNON.Box(new CANNON.Vec3(0.3, 0.3, 0.3)), 4, -6.2 + k * 0.62 + row * 0.31, 0.3 + row * 0.6, 7.5);
      m.userData.grab = true; m.userData.label = 'Grab crate';
      engine.addInteractable(m);
    }
  }

  // Trees scattered on the grass (instanced) outside the building ring
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8);
  const leafGeo = new THREE.IcosahedronGeometry(1.5, 1);
  const trunkMat = mat(0x6b4a2f, { rough: 0.9 });
  const leafMat = mat(0x4f8a3a, { rough: 0.85 });
  const count = 140;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);
  trunks.castShadow = leaves.castShadow = true;
  const m4 = new THREE.Matrix4();
  let placed = 0, seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (placed < count) {
    const a = rnd() * Math.PI * 2;
    const R = 66 + rnd() * 70;
    const x = Math.sin(a) * R, z = Math.cos(a) * R;
    const s = 0.8 + rnd() * 0.9;
    m4.compose(new THREE.Vector3(x, 1.1 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(placed, m4);
    m4.compose(new THREE.Vector3(x, 2.9 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd(), rnd())), new THREE.Vector3(s * (1 + rnd() * 0.3), s * (1.1 + rnd() * 0.4), s));
    leaves.setMatrixAt(placed, m4);
    leaves.setColorAt(placed, new THREE.Color().setHSL(0.26 + rnd() * 0.06, 0.45, 0.3 + rnd() * 0.12));
    placed++;
  }
  scene.add(trunks, leaves);

  // Boundary so nobody walks off forever
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const b = new CANNON.Body({ mass: 0 });
    b.addShape(new CANNON.Box(new CANNON.Vec3(12, 5, 0.5)));
    b.position.set(Math.sin(a) * 90, 5, Math.cos(a) * 90);
    b.quaternion.setFromEuler(0, a, 0);
    world.addBody(b);
  }

  engine.onUpdate((dt, t) => {
    core.rotation.y += dt * 0.4;
    core.rotation.x = Math.sin(t * 0.5) * 0.2;
    core.position.y = wire.position.y = 3.0 + Math.sin(t * 1.2) * 0.12;
    wire.rotation.y -= dt * 0.25;
    rings.forEach((r, i) => { r.rotation.x = t * (0.3 + i * 0.2); r.rotation.y = t * (0.2 + i * 0.15); r.position.y = core.position.y; });
    coreMat.emissiveIntensity = 0.7 + Math.sin(t * 2) * 0.2;
    guide.rotation.y = -0.3 + Math.sin(t * 0.8) * 0.25;
    guide.position.y = Math.sin(t * 2.5) * 0.03;
    gl.position.y = 2.45 + Math.sin(t * 2.5) * 0.03;
  });
}

/** Origin + yaw of a room by index */
export function roomPlacement(i, n) {
  const a = (i / n) * Math.PI * 2;
  return { origin: new THREE.Vector3(Math.sin(a) * ROOM_CENTER, 0, Math.cos(a) * ROOM_CENTER), yaw: a };
}
