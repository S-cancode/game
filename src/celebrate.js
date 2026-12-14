// Fireworks + certificate when all stars are collected.
import { THREE } from './engine.js';

export function celebrate(engine, ui) {
  const { scene } = engine;
  const bursts = [];
  const colors = [0xff7a3d, 0x7c4dff, 0x1fa463, 0xffc53d, 0x2f7bf6, 0xe0483e];
  function burst() {
    const n = 160;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const vel = [];
    const origin = new THREE.Vector3((Math.random() - 0.5) * 30, 18 + Math.random() * 8, (Math.random() - 0.5) * 30);
    for (let i = 0; i < n; i++) {
      pos.set([origin.x, origin.y, origin.z], i * 3);
      const v = new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 4);
      vel.push(v);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: colors[Math.floor(Math.random() * colors.length)], size: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, m);
    scene.add(pts);
    bursts.push({ pts, vel, life: 2.4 });
  }
  let t = 0, fired = 0;
  engine.onUpdate((dt) => {
    t += dt;
    if (fired < 24 && t > fired * 0.45) { burst(); fired++; }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= dt;
      const p = b.pts.geometry.attributes.position;
      for (let k = 0; k < b.vel.length; k++) {
        b.vel[k].y -= 4 * dt;
        p.array[k * 3] += b.vel[k].x * dt;
        p.array[k * 3 + 1] += b.vel[k].y * dt;
        p.array[k * 3 + 2] += b.vel[k].z * dt;
      }
      p.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, b.life / 2.4);
      if (b.life <= 0) { scene.remove(b.pts); b.pts.geometry.dispose(); bursts.splice(i, 1); }
    }
  });
  setTimeout(() => ui.showCard(null, null, {
    title: '🏆 You are an AI Master!',
    body: [
      'You collected every star in AI Academy. Amazing work!',
      'You now know how AI guesses words, why its memory backpack fills up, how to write clear prompts, how agents loop, how skills and tools work, how teams of AIs share jobs, how automations run by themselves, how second brains remember, how to pick the right model, how to build and sell with AI, how to stay safe, and how to build real apps.',
      'The next step is the most important one: go and build something real. Watching isn\'t enough. Trying is how you learn!',
    ],
  }, 'Certificate'), 1200);
}
