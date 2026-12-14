// Room 5 — Skill & Tool Workshop: throw the right tool into the robot's hopper; APIs are service windows.
import { THREE, CANNON, mat, signTexture } from '../engine.js';
import { makeRobot, labelSprite } from './common.js';

function iconTex(emoji, word, bg) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '120px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
  g.fillText(emoji, 128, 105);
  g.fillStyle = '#fff'; g.font = '900 34px Nunito, system-ui';
  g.fillText(word, 128, 212);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSkills(ctx) {
  const { f, engine, ui, def } = ctx;
  const JOBS = [
    { id: 'weather', job: 'Check the weather in London', tool: 'weather', window: 0, result: 'Weather API says: 18°C and sunny in London ☀️' },
    { id: 'email', job: 'Email Grandma a birthday card', tool: 'email', window: 1, result: 'Email API says: Card sent to Grandma! 💌' },
    { id: 'search', job: 'Find pizza places near me', tool: 'search', window: 2, result: 'Search API found 5 pizza places 🍕' },
    { id: 'skill', job: 'Build a website in MY style', tool: 'skill', window: -1, result: 'Skill loaded! Built the site using your style recipe 📘✨' },
  ];
  const done = new Set();

  // hopper
  const hz = 5.4;
  const hm = mat(0x39404f, { rough: 0.4, metal: 0.5 });
  f.box(0, 0.05, hz, 1.8, 0.1, 1.8, hm);
  f.box(-0.9, 0.45, hz, 0.08, 0.9, 1.8, hm);
  f.box(0.9, 0.45, hz, 0.08, 0.9, 1.8, hm);
  f.box(0, 0.45, hz - 0.9, 1.8, 0.9, 0.08, hm);
  f.box(0, 0.45, hz + 0.9, 1.8, 0.9, 0.08, hm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 4), new THREE.MeshStandardMaterial({ color: 0x1fa463, emissive: 0x1fa463, emissiveIntensity: 0.8 }));
  rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 4;
  f.add(rim, 0, 0.92, hz);
  const hl = labelSprite('⬇️ Tool hopper: throw tools in here', { bg: 'rgba(31,164,99,.95)', scale: 0.85 });
  hl.position.set(0, 1.6, hz - 0.8);
  f.group.add(hl);

  // robot on a platform behind the hopper
  f.box(0, 0.15, 7.6, 2.2, 0.3, 1.6, mat(0xe9e4da, { rough: 0.5 }));
  const robot = makeRobot(def.color, 1.35);
  f.add(robot, 0, 0.3, 7.6);
  robot.rotation.y = Math.PI;
  const rb = new CANNON.Body({ mass: 0 });
  rb.addShape(new CANNON.Cylinder(0.5, 0.5, 2.6, 12));
  const rp = f.toWorld(0, 1.3, 7.6); rb.position.set(rp.x, rp.y, rp.z);
  engine.world.addBody(rb);
  const bubble = labelSprite('Give me the right tool!', { scale: 0.75 });
  bubble.position.set(0, 3.2, 7.4);
  f.group.add(bubble);
  function say(t) {
    const s = labelSprite(t, { scale: 0.75 });
    bubble.material.map.dispose();
    bubble.material.map = s.material.map;
    bubble.scale.copy(s.scale);
  }

  // API service windows on the back wall
  const windows = ['🌦️ Weather API', '✉️ Email API', '🔎 Search API'].map((name, i) => {
    const x = -5.4 + i * 5.4;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.12), mat(0x2b3345, { rough: 0.4, metal: 0.4 }));
    f.add(frame, x, 2.6, 10.7);
    const glowM = new THREE.MeshStandardMaterial({ color: 0x0f1626, emissive: 0x1fa463, emissiveIntensity: 0.05 });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), glowM);
    pane.rotation.y = Math.PI;
    f.add(pane, x, 2.6, 10.63);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: signTexture(name, { bg: '#1fa463', size: 90, h: 220 }) }));
    sign.rotation.y = Math.PI;
    f.add(sign, x, 3.85, 10.62);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.5), mat(0x9a6b43, { rough: 0.6 }));
    f.add(counter, x, 1.72, 10.45);
    return { x, glowM };
  });
  const wl = labelSprite('APIs = service windows where programs ask other programs for help', { scale: 0.8 });
  wl.position.set(0, 4.55, 10.4);
  f.group.add(wl);

  // job screen on the right wall
  const scr = ctx.screen(3.8, 2.3, 9.72, 2.6, 7.2, -Math.PI / 2);
  let status = 'Throw a tool into the hopper!';
  function draw() {
    scr.draw((g, w, h) => {
      g.textAlign = 'left';
      g.fillStyle = '#fff'; g.font = '900 40px Nunito, system-ui';
      g.fillText("Robot's jobs today", 30, 60);
      g.font = '700 30px Nunito, system-ui';
      JOBS.forEach((j, i) => {
        g.fillStyle = done.has(j.id) ? '#6fe3a1' : '#fff';
        g.fillText(`${done.has(j.id) ? '✅' : '⬜'} ${j.job}`, 30, 130 + i * 58);
      });
      g.fillStyle = '#ffd98a'; g.font = '700 26px Nunito, system-ui';
      g.fillText(status, 30, h - 36);
    });
  }
  draw();

  // tools on a long shelf on the left
  ctx.table(-6.6, 6.2, 1.4, 6.5, 0.95);
  const shelfLabel = labelSprite('🧰 Tool shelf', { scale: 0.9 });
  shelfLabel.position.set(-6.6, 2.2, 6.2);
  f.group.add(shelfLabel);
  const TOOLS = [
    { tool: 'weather', emoji: '📡', word: 'Weather', bg: '#2f7bf6' },
    { tool: 'email', emoji: '✉️', word: 'Email', bg: '#e0483e' },
    { tool: 'search', emoji: '🔎', word: 'Search', bg: '#f2a100' },
    { tool: 'skill', emoji: '📘', word: 'Skill: My Style', bg: '#1fa463', book: true },
    { tool: 'hammer', emoji: '🔨', word: 'Hammer', bg: '#6b4a2f' },
    { tool: 'duck', emoji: '🦆', word: 'Rubber duck', bg: '#ffc53d' },
  ];
  const tools = TOOLS.map((t, i) => {
    const size = t.book ? [0.5, 0.12, 0.66] : [0.46, 0.46, 0.46];
    const tex = iconTex(t.emoji, t.word, t.bg);
    const mats = [0, 1, 2, 3, 4, 5].map(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mats);
    const o = ctx.grabbable(m, new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2)), 0.8, -6.6, 1.25, 3.6 + i * 1.05, `Grab ${t.emoji} ${t.word}`);
    o.tool = t.tool; o.word = t.word;
    return o;
  });

  // request orb that flies to an API window and back
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff3a0, emissive: 0xffe066, emissiveIntensity: 2 }));
  orb.visible = false;
  f.group.add(orb);
  let orbAnim = null;
  let busy = 0;

  function useTool(o) {
    const job = JOBS.find(j => j.tool === o.tool && !done.has(j.id));
    const home = o.body.userData.home;
    if (job) {
      busy = 2.2;
      say('Using it… ⚙️');
      status = job.window >= 0 ? 'Sending a request to the API window…' : 'Opening the skill recipe…';
      if (job.window >= 0) orbAnim = { t: 0, to: windows[job.window] };
      setTimeout(() => {
        done.add(job.id);
        status = job.result;
        say('Job done! 🎉');
        draw();
        if (done.size === JOBS.length) { ui.award(def.id, 'exp'); setTimeout(() => say('All jobs done! Thank you!'), 1500); }
      }, 1700);
      o.body.position.copy(home.p); o.body.quaternion.copy(home.q);
      o.body.velocity.setZero(); o.body.angularVelocity.setZero();
    } else if (o.tool === 'hammer' || o.tool === 'duck') {
      say(`A ${o.word.toLowerCase()} can't do any of my jobs! 🙅`);
      status = 'Wrong tool! Pick one that matches a job.';
      o.body.velocity.set(0, 6, 0);
      const back = f.toWorld(0, 0, -1).sub(f.origin).multiplyScalar(3);
      o.body.velocity.x = back.x; o.body.velocity.z = back.z;
    } else {
      say('I already did that job!');
      o.body.position.copy(home.p); o.body.quaternion.copy(home.q);
      o.body.velocity.setZero();
    }
    draw();
  }

  engine.onUpdate((dt, t) => {
    busy = Math.max(0, busy - dt);
    robot.userData.armR.rotation.x = busy > 0 ? Math.sin(t * 14) * 0.8 : 0;
    robot.userData.armL.rotation.x = busy > 0 ? -Math.sin(t * 14) * 0.8 : 0;
    if (orbAnim) {
      orbAnim.t += dt / 1.6;
      const a = new THREE.Vector3(0, 2.2, 7.6), b = new THREE.Vector3(orbAnim.to.x, 2.4, 10.4);
      const k = orbAnim.t < 0.5 ? orbAnim.t * 2 : 2 - orbAnim.t * 2;
      orb.position.lerpVectors(a, b, k);
      orb.position.y += Math.sin(k * Math.PI) * 1.0;
      orb.visible = true;
      orbAnim.to.glowM.emissiveIntensity = orbAnim.t > 0.4 && orbAnim.t < 0.7 ? 1.2 : 0.05;
      if (orbAnim.t >= 1) { orb.visible = false; orbAnim.to.glowM.emissiveIntensity = 0.05; orbAnim = null; }
    }
    if (busy > 0) return;
    const heldBody = ui.player?.held?.body;
    for (const o of tools) {
      if (o.body === heldBody) continue;
      const l = f.toLocal(new THREE.Vector3().copy(o.body.position));
      if (Math.abs(l.x) < 0.85 && Math.abs(l.z - hz) < 0.85 && l.y < 0.9) { useTool(o); break; }
    }
  });
}
