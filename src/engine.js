// Core engine: renderer, physics world, sky, procedural textures, room builder helpers.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sfx } from './audio.js';

export { THREE, CANNON };

export const GROUP_WORLD = 1;
export const GROUP_PLAYER = 2;
export const GROUP_HELD = 4;

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfe2f3, 70, 190);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 600);

  // Image based lighting for realistic reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  // Physical sky
  const sky = new Sky();
  sky.scale.setScalar(1000);
  scene.add(sky);
  const sun = new THREE.Vector3();
  const u = sky.material.uniforms;
  u.turbidity.value = 4; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
  const elevation = 48, azimuth = 150;
  sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));
  u.sunPosition.value.copy(sun);

  const hemi = new THREE.HemisphereLight(0xdcecff, 0x6b5a45, 0.9);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xfff1dd, 2.6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -34; sunLight.shadow.camera.right = 34;
  sunLight.shadow.camera.top = 34; sunLight.shadow.camera.bottom = -34;
  sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 160;
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight, sunLight.target);
  const sunDir = sun.clone().normalize();

  // Physics
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 12;
  world.solver.tolerance = 0.0005;
  const matDefault = new CANNON.Material('default');
  const matPlayer = new CANNON.Material('player');
  const matSlippery = new CANNON.Material('slippery');
  const matBouncy = new CANNON.Material('bouncy');
  const matDomino = new CANNON.Material('domino');
  world.defaultContactMaterial.friction = 0.45;
  world.defaultContactMaterial.restitution = 0.15;
  world.addContactMaterial(new CANNON.ContactMaterial(matPlayer, matDefault, { friction: 0.0, restitution: 0 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matPlayer, matSlippery, { friction: 0.0, restitution: 0 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matPlayer, matBouncy, { friction: 0.0, restitution: 0.2 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matSlippery, matDefault, { friction: 0.02, restitution: 0.1 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matBouncy, matDefault, { friction: 0.4, restitution: 0.72 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matBouncy, matBouncy, { friction: 0.4, restitution: 0.8 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matBouncy, matSlippery, { friction: 0.05, restitution: 0.6 }));
  // dominoes: slide against each other (so the lean turns into a push) but grip the floor
  world.addContactMaterial(new CANNON.ContactMaterial(matDomino, matDomino, { friction: 0.05, restitution: 0.05 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matDomino, matDefault, { friction: 0.7, restitution: 0.05 }));

  world.addContactMaterial(new CANNON.ContactMaterial(matPlayer, matDomino, { friction: 0.0, restitution: 0 }));
  const ground = new CANNON.Body({ mass: 0, material: matDefault });
  ground.addShape(new CANNON.Plane());
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const engine = {
    renderer, scene, camera, world, sunLight, sunDir,
    mats: { default: matDefault, player: matPlayer, slippery: matSlippery, bouncy: matBouncy, domino: matDomino },
    synced: [],          // {mesh, body}
    updaters: [],        // fn(dt, t)
    interactables: [],   // meshes with userData.interact / userData.grab
    time: 0,
  };

  engine.sync = (mesh, body) => {
    engine.synced.push({ mesh, body });
    mesh.userData.body = body;
    body.userData = body.userData || {};
    body.userData.mesh = mesh;
    // impact sounds scaled by how hard things hit
    if (body.type === CANNON.Body.DYNAMIC) {
      body.addEventListener('collide', (e) => {
        const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (v > 1.2) sfx.thud(v, body.boundingRadius || 0.4);
      });
    }
  };
  engine.unsync = (body) => {
    const i = engine.synced.findIndex(s => s.body === body);
    if (i >= 0) engine.synced.splice(i, 1);
  };
  engine.onUpdate = (fn) => engine.updaters.push(fn);
  engine.addInteractable = (mesh) => { engine.interactables.push(mesh); return mesh; };
  engine.removeInteractable = (mesh) => {
    const i = engine.interactables.indexOf(mesh);
    if (i >= 0) engine.interactables.splice(i, 1);
  };

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  engine.followShadow = (pos) => {
    sunLight.target.position.set(pos.x, 0, pos.z);
    sunLight.position.set(pos.x + sunDir.x * 80, sunDir.y * 80, pos.z + sunDir.z * 80);
  };

  return engine;
}

// ---------------------------------------------------------------- textures
const texCache = new Map();
function noiseCanvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  return c;
}
function canvasTex(canvas, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function woodTexture(hue = '#b07a4a') {
  const key = 'wood' + hue;
  if (texCache.has(key)) return texCache.get(key);
  const r = rand(7);
  const c = noiseCanvas(512, (g, s) => {
    g.fillStyle = hue; g.fillRect(0, 0, s, s);
    const planks = 6, ph = s / planks;
    for (let i = 0; i < planks; i++) {
      const shade = (r() - 0.5) * 30;
      g.fillStyle = `rgba(${shade > 0 ? 255 : 0},${shade > 0 ? 230 : 0},${shade > 0 ? 200 : 0},${Math.abs(shade) / 255})`;
      g.fillRect(0, i * ph, s, ph);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.08})`;
        g.lineWidth = 1 + r() * 2;
        const y = i * ph + r() * ph;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 3 * r());
        g.stroke();
      }
      g.fillStyle = 'rgba(40,20,5,.55)'; g.fillRect(0, i * ph, s, 2);
      const off = r() * s;
      g.fillRect(off, i * ph, 2, ph);
    }
  });
  const t = canvasTex(c);
  texCache.set(key, t);
  return t;
}

export function tileTexture(base = '#e9e4da', line = '#bdb5a6', n = 4) {
  const key = 'tile' + base + line + n;
  if (texCache.has(key)) return texCache.get(key);
  const r = rand(11);
  const c = noiseCanvas(512, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const cs = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = (r() - 0.5) * 18;
      g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
      g.fillRect(i * cs, j * cs, cs, cs);
    }
    for (let k = 0; k < 3000; k++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.04})`;
      g.fillRect(r() * s, r() * s, 2, 2);
    }
    g.strokeStyle = line; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * cs, 0); g.lineTo(i * cs, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cs); g.lineTo(s, i * cs); g.stroke();
    }
  });
  const t = canvasTex(c);
  texCache.set(key, t);
  return t;
}

export function plasterTexture(base = '#f1ece2') {
  const key = 'plaster' + base;
  if (texCache.has(key)) return texCache.get(key);
  const r = rand(23);
  const c = noiseCanvas(256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 5000; k++) {
      const a = r() * 0.05;
      g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3);
    }
  });
  const t = canvasTex(c);
  texCache.set(key, t);
  return t;
}

export function grassTexture() {
  if (texCache.has('grass')) return texCache.get('grass');
  const r = rand(5);
  const c = noiseCanvas(512, (g, s) => {
    g.fillStyle = '#5d8f3e'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 16000; k++) {
      const l = 30 + r() * 30;
      g.fillStyle = `hsla(${90 + r() * 30}, ${40 + r() * 20}%, ${l}%, .5)`;
      g.fillRect(r() * s, r() * s, 1 + r() * 2, 2 + r() * 5);
    }
  });
  const t = canvasTex(c, 60);
  texCache.set('grass', t);
  return t;
}

// ---------------------------------------------------------------- materials
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = JSON.stringify([color, opts.rough, opts.metal, opts.emissive, opts.opacity, !!opts.map, opts.name]);
  if (!opts.map && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: opts.rough ?? 0.6, metalness: opts.metal ?? 0.0,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1,
    map: opts.map ?? null,
  });
  if (!opts.map) matCache.set(key, m);
  return m;
}
export const glassMat = () => new THREE.MeshPhysicalMaterial({
  color: 0xdff4ff, roughness: 0.05, metalness: 0, transmission: 0.9, thickness: 0.2,
  transparent: true, opacity: 0.35, ior: 1.45,
});

// ---------------------------------------------------------------- text / panels
export function wrapText(g, text, x, y, maxW, lineH) {
  const paragraphs = String(text).split('\n');
  let yy = y;
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxW && line) {
        g.fillText(line, x, yy); line = w; yy += lineH;
      } else line = test;
    }
    g.fillText(line, x, yy); yy += lineH;
  }
  return yy;
}

export function textPanelTexture({ title, body = '', color = '#2f7bf6', w = 1024, h = 640, titleSize = 64, bodySize = 38, footer = '' }) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.fillRect(0, 0, w, 18);
  g.fillStyle = '#1d2330';
  g.font = `900 ${titleSize}px Nunito, ui-rounded, system-ui, sans-serif`;
  g.textBaseline = 'top';
  const ty = wrapText(g, title, 48, 48, w - 96, titleSize * 1.08);
  g.fillStyle = '#4a5263';
  g.font = `600 ${bodySize}px Nunito, ui-rounded, system-ui, sans-serif`;
  wrapText(g, body, 48, ty + 16, w - 96, bodySize * 1.3);
  if (footer) {
    g.fillStyle = color;
    g.font = `800 ${Math.round(bodySize * 0.85)}px Nunito, ui-rounded, system-ui, sans-serif`;
    g.fillText(footer, 48, h - 48 - bodySize * 0.85);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function signTexture(text, { bg = '#1d2330', fg = '#ffffff', w = 1024, h = 256, size = 110, weight = 900 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `${weight} ${size}px Nunito, ui-rounded, system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = size;
  while (g.measureText(text).width > w - 40 && s > 20) { s -= 4; g.font = `${weight} ${s}px Nunito, ui-rounded, system-ui, sans-serif`; }
  g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A live-updating canvas screen. Returns {mesh, draw(fn)}. */
export function makeScreen(w, h, px = 512, bg = '#0f1626') {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round(px * h / w);
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4 }));
  const screen = {
    mesh, canvas: c, g,
    draw(fn) {
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      fn(g, c.width, c.height);
      tex.needsUpdate = true;
    },
  };
  return screen;
}

// ---------------------------------------------------------------- room frame
/**
 * A Room is a local coordinate frame (origin + yaw). Local -Z faces the hub.
 * Helpers create meshes in the room group and physics bodies in world space.
 */
export class Frame {
  constructor(engine, origin, yaw) {
    this.engine = engine;
    this.origin = origin.clone();
    this.yaw = yaw;
    this.group = new THREE.Group();
    this.group.position.copy(origin);
    this.group.rotation.y = yaw;
    engine.scene.add(this.group);
    this.q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  }
  toWorld(x, y, z) {
    return new THREE.Vector3(x, y, z).applyQuaternion(this.q).add(this.origin);
  }
  toLocal(v) {
    return v.clone().sub(this.origin).applyQuaternion(this.q.clone().invert());
  }
  worldQuat(localEuler) {
    const lq = new THREE.Quaternion().setFromEuler(localEuler || new THREE.Euler());
    return this.q.clone().multiply(lq);
  }
  /** static box with collider */
  box(x, y, z, w, h, d, material, { rot = null, collide = true, cast = true, receive = true, phys = null } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.copy(rot);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    this.group.add(mesh);
    if (collide) {
      const body = new CANNON.Body({ mass: 0, material: phys || this.engine.mats.default });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
      const p = this.toWorld(x, y, z);
      body.position.set(p.x, p.y, p.z);
      const q = this.worldQuat(rot);
      body.quaternion.set(q.x, q.y, q.z, q.w);
      this.engine.world.addBody(body);
      mesh.userData.staticBody = body;
    }
    return mesh;
  }
  /** visual-only mesh */
  add(mesh, x = 0, y = 0, z = 0) {
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    return mesh;
  }
  /** dynamic physics object: shape in local coords, returns {mesh, body} */
  dynamic(mesh, shape, mass, x, y, z, { rot = null, material = null, linearDamping = 0.05, angularDamping = 0.1, sleep = true } = {}) {
    const body = new CANNON.Body({ mass, material: material || this.engine.mats.default, linearDamping, angularDamping });
    if (Array.isArray(shape)) shape.forEach(s => body.addShape(s.shape, s.offset, s.orient));
    else body.addShape(shape);
    const p = this.toWorld(x, y, z);
    body.position.set(p.x, p.y, p.z);
    const q = this.worldQuat(rot);
    body.quaternion.set(q.x, q.y, q.z, q.w);
    body.allowSleep = sleep;
    body.sleepSpeedLimit = 0.15;
    body.sleepTimeLimit = 0.6;
    this.engine.world.addBody(body);
    mesh.castShadow = true; mesh.receiveShadow = true;
    this.engine.scene.add(mesh);
    this.engine.sync(mesh, body);
    body.userData.home = { p: body.position.clone(), q: body.quaternion.clone() };
    return { mesh, body };
  }
  /** Floor slab (visual). */
  floor(w, d, material, y = 0.01) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }
  /** Panel with a texture, facing local +Z by default. */
  panel(tex, w, h, x, y, z, ry = 0, frameColor = 0x2b3345) {
    const g = new THREE.Group();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
    face.position.z = 0.051;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.1), mat(frameColor, { rough: 0.5, metal: 0.2 }));
    back.castShadow = true;
    g.add(back, face);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.group.add(g);
    face.userData.panelGroup = g;
    return face;
  }
  /** Is a world point within local AABB (min/max Vector3 local)? */
  containsWorld(p, min, max) {
    const l = this.toLocal(new THREE.Vector3(p.x, p.y, p.z));
    return l.x >= min.x && l.x <= max.x && l.y >= min.y && l.y <= max.y && l.z >= min.z && l.z <= max.z;
  }
}

/** Reset a dynamic body to where it started. */
export function resetBody(body, p, q) {
  const home = body.userData.home;
  body.position.copy(p || home.p);
  body.quaternion.copy(q || home.q);
  body.velocity.setZero();
  body.angularVelocity.setZero();
  body.wakeUp();
}

export function v3(x, y, z) { return new THREE.Vector3(x, y, z); }
